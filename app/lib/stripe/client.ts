import Stripe from "stripe";

// True only once a real secret key is set. Routes that touch Stripe must
// check this BEFORE calling the SDK — with the placeholder key below,
// `stripe.*` calls would still compile and run, but every real API call
// would fail with a confusing Stripe auth error instead of a clear
// "not configured yet" response.
export const isStripeConfigured = !!process.env.STRIPE_SECRET_KEY;

// Constructing the client never throws either way (the SDK doesn't
// validate the key format at construction, only when a call is made), so
// importing this module is always safe — that's what keeps `next build`
// working with no Stripe env vars set at all.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder_not_configured");
