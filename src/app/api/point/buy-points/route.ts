import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { BuyPointsRequest, ThirdPartyApiResponse } from '@/types/type';

export async function POST(request: NextRequest) {
  try {
    // Parse the request body
    const body: BuyPointsRequest = await request.json();

    // Validate required fields
    if (!body.order_id || !body.item_details || !Array.isArray(body.item_details)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid request body. Missing required fields: order_id or item_details' 
        },
        { status: 400 }
      );
    }

    // Validate item_details structure
    for (const item of body.item_details) {
      if (!item.name || !item.category || typeof item.point_price !== 'number' || typeof item.quantity !== 'number') {
        return NextResponse.json(
          { 
            success: false,
            error: 'Invalid item_details structure. Each item must have name, category, point_price (number), and quantity (number)' 
          },
          { status: 400 }
        );
      }
    }

    // Get environment variables
    const thirdPartyUrl = process.env.THIDR_PARTY_URL;
    const thirdPartyToken = process.env.JWT_SECRET;

    if (!thirdPartyUrl || !thirdPartyToken) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Server configuration error. Missing required environment variables.' 
        },
        { status: 500 }
      );
    }

    // Prepare headers for third-party API
    const headers = {
      'Authorization': `Bearer ${thirdPartyToken}`,
      'Content-Type': 'application/json'
    };

    // Make request to third-party API
    const thirdPartyResponse = await axios.post<ThirdPartyApiResponse>(
      thirdPartyUrl,
      body, // Pass the body as-is to third-party
      { 
        headers,
        timeout: 30000 // 30 seconds timeout
      }
    );

    // Check if third-party API response indicates success
    if (thirdPartyResponse.data.status === 200 && thirdPartyResponse.data.data.snap_url) {
      // Return success response with snap_url
      return NextResponse.json(
        {
          success: true,
          message: thirdPartyResponse.data.message,
          snap_url: thirdPartyResponse.data.data.snap_url,
          token: thirdPartyResponse.data.data.token
        },
        { status: 200 }
      );
    } else {
      // Third-party API returned non-success status
      return NextResponse.json(
        {
          success: false,
          error: 'Payment processing failed',
          message: thirdPartyResponse.data.message || 'Failed to process payment'
        },
        { status: 400 }
      );
    }

  } catch (error) {

    // Handle axios errors specifically
    if (axios.isAxiosError(error)) {
      if (error.response) {
        // Third-party API returned an error response


        return NextResponse.json(
          {
            success: false,
            error: 'Third-party API error',
            message: error.response.data?.message || 'Unknown error from third-party service',
            details: error.response.data
          },
          { status: 500 }
        );
      } else if (error.request) {
        // Request was made but no response received
        return NextResponse.json(
          {
            success: false,
            error: 'Network error',
            message: 'Failed to connect to third-party service'
          },
          { status: 500 }
        );
      } else {
        // Something else happened while setting up the request
        return NextResponse.json(
          {
            success: false,
            error: 'Request configuration error',
            message: error.message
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
          error: 'Invalid JSON in request body',
          message: error.message
        },
        { status: 400 }
      );
    }

    // Generic error handler
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'An unexpected error occurred'
      },
      { status: 500 }
    );
  }
}
