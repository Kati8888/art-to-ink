import Stripe from "stripe";
import { getRuntimeEnv } from "@/lib/runtime-env";

let stripeClient: Stripe | undefined;

export async function getStripe(): Promise<Stripe> {
  if (!stripeClient) {
    const secretKey = (await getRuntimeEnv("STRIPE_SECRET_KEY")).trim();
    if (!secretKey.startsWith("sk_live_") && !secretKey.startsWith("sk_test_")) {
      throw new Error("STRIPE_SECRET_KEY must be a Stripe secret key beginning with sk_live_ or sk_test_.");
    }
    stripeClient = new Stripe(secretKey, {
      httpClient: Stripe.createFetchHttpClient(),
    });
  }
  return stripeClient;
}
