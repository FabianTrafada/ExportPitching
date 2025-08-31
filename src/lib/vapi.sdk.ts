import Vapi from "@vapi-ai/web";

const apiKey = process.env.NEXT_PUBLIC_VAPI_AI_KEY;

if (!apiKey) {
  // Surface a clear error in the browser console during development/production
  // so the app doesn't fail silently with opaque errors.
  // Calls will fail to start without a valid key.
  // eslint-disable-next-line no-console
  console.error("NEXT_PUBLIC_VAPI_AI_KEY is not set. Please configure it in your environment.");
}

export const vapi = new Vapi(apiKey || "");