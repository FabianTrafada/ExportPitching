"use server";

import { db } from "@/db/neon";
import { order } from "@/db/schema";
import { eq } from "drizzle-orm";

export interface OrderData {
  id: number;
  userId: string;
  type: string;
  amount: string;
  status: string;
  transactionId: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export async function getOrderByTransactionId(transactionId: string): Promise<OrderData | null> {
  try {
    const result = await db
      .select()
      .from(order)
      .where(eq(order.transactionId, transactionId))
      .limit(1);

    if (result.length === 0) {
      return null;
    }

    return result[0];
  } catch (error) {
    console.error("Error fetching order:", error);
    return null;
  }
}

export async function getOrderStatus(transactionId: string): Promise<string | null> {
  try {
    const result = await db
      .select({ status: order.status })
      .from(order)
      .where(eq(order.transactionId, transactionId))
      .limit(1);

    if (result.length === 0) {
      return null;
    }

    return result[0].status;
  } catch (error) {
    console.error("Error fetching order status:", error);
    return null;
  }
}
