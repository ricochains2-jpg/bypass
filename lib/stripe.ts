import Stripe from "stripe";
import { getC } from "./config";
export async function stripeCtx() {
  const mode = (await getC("stripe.mode")) === "live" ? "live" : "test";
  if (mode === "live" && (await getC("stripe.liveConfirmed")) !== "1") throw new Error("Live mode has not been confirmed by an admin");
  const sk = await getC(`stripe.${mode}.sk`);
  if (!sk) throw new Error(`Stripe ${mode} secret key is not set`);
  return { stripe: new Stripe(sk), mode, currency: (await getC("stripe.currency")) || "usd" };
}
