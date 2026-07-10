// Supabase Edge Function: payout-return-page
//
// Stripe's Account Links API (connect-onboarding-link) rejects custom app
// URL schemes for return_url/refresh_url — they must be real http(s) URLs.
// Since this app has no web domain of its own (no Associated Domains/App
// Links set up for a true universal-link handoff), this function serves a
// tiny static HTML page as that https destination. The driver app doesn't
// try to auto-detect completion from this page's URL at all — it just opens
// the whole onboarding flow in a plain in-app browser (WebBrowser.openBrowserAsync)
// and re-checks real payout status via get-payout-status once the driver
// taps "Done" to close it. This page exists purely to give the driver a
// clear, correct-feeling landing point rather than leaving them on Stripe's
// own domain with no indication they're finished.
//
// Public, unauthenticated — this is just a static page, no user data involved.
//
// Deploy with:
//   supabase functions deploy payout-return-page

const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Payout Setup Complete</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #1F1F1F;
        color: #F5F5F5;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        text-align: center;
        padding: 24px;
      }
      .card { max-width: 320px; }
      .icon { font-size: 48px; margin-bottom: 16px; }
      h1 { font-size: 20px; margin: 0 0 8px; }
      p { font-size: 14px; color: #B0B0B0; line-height: 1.5; margin: 0; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="icon">✅</div>
      <h1>You're all set!</h1>
      <p>You can close this window and return to the Companion driver app.</p>
    </div>
  </body>
</html>`;

Deno.serve(() => {
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
});
