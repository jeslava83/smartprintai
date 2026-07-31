import Stripe from "stripe";

// STRIPE_SECRET_KEY must be set before any route that imports this runs in
// production — left empty-safe here so the rest of the app (and `tsc`)
// keeps working while it's still unconfigured in .env.local.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder");
