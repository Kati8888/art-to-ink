import Stripe from "stripe";
import { getRuntimeEnv } from "@/lib/runtime-env";

let stripeClient: Stripe | undefined;

export async function getStripe(): Promise<Stripe> {
  if (!stripeClient) {
    const secretKey = await getRuntimeEnv("STRIPE_SECRET_KEY");
    stripeClient = new Stripe(secretKey, { httpClient: Stripe.createFetchHttpClient() });
  }
  return stripeClient;
}
