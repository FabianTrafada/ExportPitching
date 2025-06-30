import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/db/neon";
import { order, users } from "@/db/schema";
import { eq } from "drizzle-orm";

// Define webhook payload type
interface WebhookPayload {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  transaction_id: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_time?: string;
  settlement_time?: string;
}

export async function POST(req: NextRequest) {
  try {
    // Parse webhook body
    const body: WebhookPayload = await req.json();
    
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = body;

    // Validate required fields
    if (!order_id || !status_code || !gross_amount || !signature_key || !transaction_status) {
      console.error("Missing required webhook fields:", body);
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Verify signature
    const serverKey = process.env.SIGNATURE_MIDTRANS;
    if (!serverKey) {
      console.error("Missing SIGNATURE_MIDTRANS environment variable");
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    const mySignature = crypto
      .createHash('sha512')
      .update(order_id + status_code + gross_amount + serverKey)
      .digest('hex');

    console.log('Generated signature:', mySignature);
    console.log('Received signature:', signature_key);

    if (mySignature !== signature_key) {
      console.error("Invalid signature. Webhook rejected.");
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 403 }
      );
    }

    console.log('Webhook received:', body);

    // Find the order in database
    const existingOrder = await db
      .select()
      .from(order)
      .where(eq(order.transactionId, order_id))
      .limit(1);

    if (existingOrder.length === 0) {
      console.error(`Order not found for transaction ID: ${order_id}`);
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    const currentOrder = existingOrder[0];

    // Determine new order status based on transaction_status
    let newStatus: string;
    let shouldUpdateUserCredits = false;

    switch (transaction_status) {
      case 'capture':
        if (fraud_status === 'accept') {
          newStatus = 'completed';
          shouldUpdateUserCredits = true;
        } else if (fraud_status === 'challenge') {
          newStatus = 'pending';
        } else {
          newStatus = 'failed';
        }
        break;
      
      case 'settlement':
        newStatus = 'completed';
        shouldUpdateUserCredits = true;
        break;
      
      case 'pending':
        newStatus = 'pending';
        break;
      
      case 'deny':
      case 'cancel':
      case 'expire':
      case 'failure':
        newStatus = 'failed';
        break;
      
      default:
        console.warn(`Unknown transaction status: ${transaction_status}`);
        newStatus = 'pending';
    }

    // Update order status
    await db
      .update(order)
      .set({
        status: newStatus,
        updatedAt: new Date(),
      })
      .where(eq(order.transactionId, order_id));

    console.log(`Order ${order_id} status updated to: ${newStatus}`);

    // If payment is successful, update user credits
    if (shouldUpdateUserCredits && currentOrder.status !== 'completed') {
      try {
        const creditAmount = parseFloat(currentOrder.amount);
        
        // Find user and update credits
        const userResult = await db
          .select({ 
            credit: users.credit // Column name is 'credit' not 'credits'
          })
          .from(users)
          .where(eq(users.clerkUserId, currentOrder.userId))
          .limit(1);

        if (userResult.length > 0) {
          const currentCredits = Number(userResult[0].credit) || 0;
          const newCredits = currentCredits + Math.floor(creditAmount); // Convert to integer

          await db
            .update(users)
            .set({
              credit: newCredits,
              updatedAt: new Date(),
            })
            .where(eq(users.clerkUserId, currentOrder.userId));

          console.log(`User ${currentOrder.userId} credits updated: ${currentCredits} -> ${newCredits}`);
        } else {
          console.error(`User not found: ${currentOrder.userId}`);
        }
      } catch (creditError) {
        console.error("Error updating user credits:", creditError);
        // Don't fail the webhook if credit update fails
        // The order status is already updated successfully
      }
    }

    // Log successful webhook processing
    console.log(`Webhook processed successfully for order: ${order_id}`);

    return NextResponse.json(
      { 
        message: "Webhook processed successfully",
        order_id,
        status: newStatus 
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Webhook processing error:", error);
    
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { 
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

// Optional: Add GET method for webhook URL verification
export async function GET() {
  return NextResponse.json(
    { message: "Webhook endpoint is active" },
    { status: 200 }
  );
}