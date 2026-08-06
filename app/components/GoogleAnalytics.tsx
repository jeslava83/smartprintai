import Script from "next/script";

// Loads GA4's gtag.js site-wide. Renders nothing if the property hasn't
// been created yet (no NEXT_PUBLIC_GA_MEASUREMENT_ID) — same
// graceful-degradation pattern as isStripeConfigured, so the app works
// before and after the user sets up Google Analytics.
export default function GoogleAnalytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  if (!gaId) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}');
        `}
      </Script>
    </>
  );
}
