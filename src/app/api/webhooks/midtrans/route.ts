import { NextRequest } from "next/server";
import crypto from "crypto";

export async function POST(req: NextRequest) {
    const body = await req.json();

    const {
        order_id,
        status_code,
        gross_amount,
        // signature_key,
    } = body

    const mySignature = crypto
        .createHash('sha512')
        .update(order_id + status_code + gross_amount + process.env.SIGNATURE_MIDTRANS!)
        .digest('hex')

    console.log(mySignature)
    
    // if (mySignature !== signature_key) {
    //     return new Response('Invalid signature', { status: 403 })
    // }

    console.log('Webhook diteima:', body)

    return new Response("Received", { status: 200 })
}