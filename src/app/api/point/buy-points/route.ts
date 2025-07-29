import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { BuyPointsRequest, ThirdPartyApiResponse } from "@/types/type";
import { db } from "@/db/neon";
import { order, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";

export async function POST(request: NextRequest) {
  try {
    const tokenCookie = (await cookies()).get('jwt');

    if (!tokenCookie || !tokenCookie.value) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized. Please provide authentication token.",
        },
        { status: 401 }
      );
    }

    const token = tokenCookie.value;

    // Verify EEI JWT token with their API
    let eeiUserData;
    try {
      const eeiResponse = await fetch(process.env.THIRD_PARTY_URL + '/auth/me', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!eeiResponse.ok) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid or expired token.",
          },
          { status: 401 }
        );
      }

      const eeiData = await eeiResponse.json();
      if (!eeiData || !eeiData.data || !eeiData.data.id) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid token response.",
          },
          { status: 401 }
        );
      }

      eeiUserData = eeiData.data;
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Token verification failed.",
        },
        { status: 401 }
      );
    }

    // Get user from database using EEI user ID
    const user = await db.query.users.findFirst({
      where: eq(users.clerkUserId, eeiUserData.id),
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "User not found.",
        },
        { status: 404 }
      );
    }
    // Parse the request body
    const body: BuyPointsRequest = await request.json();

    // Validate required fields
    if (
      !body.order_id ||
      !body.item_details ||
      !Array.isArray(body.item_details)
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid request body. Missing required fields: order_id or item_details",
        },
        { status: 400 }
      );
    }

    console.log(body);

    // Validate item_details structure
    for (const item of body.item_details) {
      if (
        !item.name ||
        !item.category ||
        typeof item.point_price !== "number" ||
        typeof item.quantity !== "number"
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Invalid item_details structure. Each item must have name, category, point_price (number), and quantity (number)",
          },
          { status: 400 }
        );
      }
    }

    const firstItem = body.item_details[0];

    try {
      await db.insert(order).values({
        userId: user.clerkUserId, // Use EEI user ID stored in clerkUserId field
        type: "credit_purchase",
        amount: firstItem.point_price.toString(),
        transactionId: body.order_id,
        status: "pending",
      });
    } catch (dbError) {
      console.error("Database insert error:", dbError);
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create order record",
          message: "Database error occurred",
        },
        { status: 500 }
      );
    }

    // Get environment variables
    const thirdPartyToken = process.env.JWT_SECRET;
    const thirdPartyUrl = process.env.THIRD_PARTY_URL + '/point/buy-point';

    if (!thirdPartyUrl || !thirdPartyToken) {
      await db
        .update(order)
        .set({
          status: "failed",
          updatedAt: new Date(),
        })
        .where(eq(order.transactionId, body.order_id));

      return NextResponse.json(
        {
          success: false,
          error:
            "Server configuration error. Missing required environment variables.",
        },
        { status: 500 }
      );
    }

    // Prepare headers for third-party API
    const headers = {
      Authorization: `Bearer ${thirdPartyToken}`,
      "Content-Type": "application/json",
    };

    // Make request to third-party API
    const thirdPartyResponse = await axios.post<ThirdPartyApiResponse>(
      thirdPartyUrl,
      body, // Pass the body as-is to third-party
      {
        headers,
      }
    );

    // Check if third-party API response indicates success
    if (
      thirdPartyResponse.data.status === 200 &&
      thirdPartyResponse.data.data.snap_url
    ) {
      await db
        .update(order)
        .set({
          status: "pending", // will be updated by webhook
          updatedAt: new Date(),
        })
        .where(eq(order.transactionId, body.order_id));

      // Return success response with snap_url
      return NextResponse.json(
        {
          success: true,
          message: thirdPartyResponse.data.message,
          snap_url: thirdPartyResponse.data.data.snap_url,
          token: thirdPartyResponse.data.data.token,
        },
        { status: 200 }
      );
    } else {
      await db
        .update(order)
        .set({
          status: "failed",
          updatedAt: new Date(),
        })
        .where(eq(order.transactionId, body.order_id));
      // Third-party API returned non-success status
      return NextResponse.json(
        {
          success: false,
          error: "Payment processing failed",
          message:
            thirdPartyResponse.data.message || "Failed to process payment",
        },
        { status: 400 }
      );
    }
  } catch (error) {
    const body = await request.json().catch(() => ({}));
    if (body.order_id) {
      try {
        await db
          .update(order)
          .set({
            status: "failed",
            updatedAt: new Date(),
          })
          .where(eq(order.transactionId, body.order_id));
      } catch (updateError) {
        console.error("Failed to update order status:", updateError);
      }

      // Handle axios errors specifically
      if (axios.isAxiosError(error)) {
        if (error.response) {
          // Third-party API returned an error response
          return NextResponse.json(
            {
              success: false,
              error: "Third-party API error",
              message:
                error.response.data?.message ||
                "Unknown error from third-party service",
              details: error.response.data,
            },
            { status: 500 }
          );
        } else if (error.request) {
          // Request was made but no response received
          return NextResponse.json(
            {
              success: false,
              error: "Network error",
              message: "Failed to connect to third-party service",
            },
            { status: 500 }
          );
        } else {
          // Something else happened while setting up the request
          return NextResponse.json(
            {
              success: false,
              error: "Request configuration error",
              message: error.message,
            },
            { status: 500 }
          );
        }
      }

      // Handle other types of errors (parsing, validation, etc.)
      if (error instanceof SyntaxError) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid JSON in request body",
            message: error.message,
          },
          { status: 400 }
        );
      }

      // Generic error handler
      return NextResponse.json(
        {
          success: false,
          error: "Internal server error",
          message:
            error instanceof Error
              ? error.message
              : "An unexpected error occurred",
        },
        { status: 500 }
      );
    }
  }
}
