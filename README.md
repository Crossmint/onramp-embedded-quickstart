


<div align="center">
<img width="200" alt="Image" src="https://github.com/user-attachments/assets/8b617791-cd37-4a5a-8695-a7c9018b7c70" />
<br>
<br>
<h1>Onramp Embedded Quickstart</h1>

<div align="center">
<a href="https://www.crossmint.com/quickstarts">All Quickstarts</a> | <a href="https://docs.crossmint.com/payments/embedded/quickstarts/onramp">Onramp Embedded Docs</a>
</div>

<br>
<br>
</div>

## Introduction
Create and fund a crypto wallet using Crossmint Onramp with embedded checkout. This quickstart demonstrates creating an order and using Crossmint's embedded checkout component to handle KYC, payment collection, and delivery automatically.

### Key features
- Accept fiat payments via credit and debit cards
- Create an onramp order
- Embedded checkout handles KYC, payment, and delivery automatically
- Deliver funds directly to a buyer's wallet
- Simple integration with minimal code

## Deploy
Easily deploy the template to Vercel with the button below. You will need to set the required environment variables in the Vercel dashboard.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FCrossmint%2Fonramp-embedded-quickstart&env=NEXT_PUBLIC_CROSSMINT_CLIENT_SIDE_API_KEY,CROSSMINT_SERVER_SIDE_API_KEY,NEXT_PUBLIC_CROSSMINT_ENV)

## Setup
1. Clone the repository and navigate to the project folder:
```bash
git clone https://github.com/crossmint/onramp-embedded-quickstart.git && cd onramp-embedded-quickstart
```

2. Install all dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
# or
bun install
```

3. Set up the environment variables:
```bash
cp .env.template .env
```

4. Get your Crossmint API keys and add them to the `.env` file. In staging environment, all scopes are enabled by default. This project requires two keys:
   - A [server-side API key](https://docs.crossmint.com/introduction/platform/api-keys/server-side) for creating onramp orders, with scopes `orders.read` and `orders.create`.
   - A [client-side API key](https://docs.crossmint.com/introduction/platform/api-keys/client-side) for the embedded checkout component.
```bash
CROSSMINT_SERVER_SIDE_API_KEY=your_server_api_key
NEXT_PUBLIC_CROSSMINT_CLIENT_SIDE_API_KEY=your_client_api_key

# staging | production
NEXT_PUBLIC_CROSSMINT_ENV=staging
```

5. Run the development server:
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

## Owning the identity verification step

By default, checkout renders identity verification inside its own iframe. Pass
`identityVerificationHandling="external"` and checkout renders nothing for that step, so you mount
`CrossmintIdentityVerification` anywhere in your own layout.

This branch has three demos behind a picker at the top of the widget, so you flip between them at
runtime with no restart.

```tsx
<CrossmintProvider apiKey={clientApiKey}>
  <CrossmintCheckoutProvider>
    <YourStep orderId={orderId} clientSecret={clientSecret} />
  </CrossmintCheckoutProvider>
</CrossmintProvider>

// inside YourStep. useCrossmintCheckout throws outside CrossmintCheckoutProvider.
const { order } = useCrossmintCheckout();
const credentials = getIdentityVerificationCredentials(order);

<CrossmintEmbeddedCheckout
  orderId={orderId}
  clientSecret={clientSecret}
  identityVerificationHandling="external"
  payment={...}
/>
{credentials != null && (
  <CrossmintIdentityVerification credentials={credentials} onComplete={...} />
)}
```

Checkout puts the credentials on the order it already broadcasts, so you subscribe to no extra event
and hold no state. Two footguns:

- Key your widget off the credentials. Checkout polls the order every 3s and re-broadcasts a fresh
  object each tick, so a `useEffect([order])` remounts the verification widget mid-flow. Render
  straight from `getIdentityVerificationCredentials(order)`: the widget derives its iframe `src` from
  the credential values, so a fresh-but-equal object does not reload the iframe.
- Once the order's payment status flips to `manual-kyc`, checkout stops polling and shows the buyer a
  "we will email you" screen. The `manual-kyc` update is the last one you get. Poll
  `GET /orders/{orderId}` yourself with the `orderClientSecret` from `useCrossmintCheckout()` if you
  need the outcome live.

## Trying the three demos

| Picker pill | Renders | What it exercises |
|---|---|---|
| Checkout KYC | embedded checkout, no extra prop | checkout rendering the verification step itself |
| Merchant KYC | checkout with `identityVerificationHandling="external"` plus this app's own slot | the `identityVerificationHandling="external"` path from the section above |
| Standalone | `CrossmintIdentityVerification` alone, no checkout on the page | the hosted `/sdk/unstable/identity-verification` route |

A debug panel under the widget shows the verification events plus the iframe heights, whether the
verification iframe reached the parent document, and whether the
`identityVerificationHandling=external` query parameter rode along on the checkout iframe `src`. You
read a pass off the page instead of devtools.

The row to watch is `identity iframe location`. `EXPECTED, NOT IN PARENT DOCUMENT` means credentials
exist but no iframe mounted. It cannot tell nested from not-yet-mounted, because the checkout iframe
is cross-origin and its `contentDocument` is unreadable from here.

### Before the first run

Everything below assumes `## Setup` steps 1 through 4 are done.

**1. Build the SDK from two open PRs.** `@crossmint/client-sdk-react-ui@4.4.0` exports
`CrossmintIdentityVerification`, but `identityVerificationHandling` and
`getIdentityVerificationCredentials` are still on
[crossmint-sdk#2005](https://github.com/Crossmint/crossmint-sdk/pull/2005), and the renamed route is
on [#2011](https://github.com/Crossmint/crossmint-sdk/pull/2011). `components/onramp.tsx` imports the
credentials helper at module scope, so all three demos fail to compile against the published package,
not only Merchant KYC.

```bash
cd <path-to>/crossmint-sdk        # your clone, absolute path
git fetch origin main
git switch -c kyc-demo-integration origin/main
git merge --no-edit origin/angel/kyc-external-handling   # #2005
git merge --no-edit origin/angel/eng4-337-route-path     # #2011
pnpm turbo build --filter @crossmint/client-sdk-base \
                 --filter @crossmint/client-sdk-window \
                 --filter @crossmint/client-sdk-react-ui
```

Both merges applied clean on 2026-08-07. If either conflicts now, the PR branch has drifted from
main; rebase it there rather than resolving here. Confirm the build carries both halves:

```bash
grep -rq identity-verification packages/client/base/dist --include='*.js' && echo "route: ok"
grep -rq event.source packages/client/window/dist --include='*.js' && echo "transport: ok"
```

Then point this app at that build. Use your own absolute path:

```jsonc
// package.json: do not commit this, the path is machine-specific
"pnpm": {
  "overrides": {
    "@crossmint/client-sdk-react-ui": "link:<path-to>/crossmint-sdk/packages/client/ui/react-ui"
  }
}
```

```bash
pnpm install
```

Rerun that `turbo build` after every SDK change, then re-run the two greps. This app consumes `dist`
through the link, so a stale build gives you a clean compile, a browser with no error, and a checkout
iframe that never mounts.

**2. Point the app at a backend that supports the flag.** An older backend drops the query parameter,
renders its own verification step anyway, and the buyer gets two widgets driving one inquiry. In
`.env`:

```bash
NEXT_PUBLIC_CROSSMINT_BASE_URL=http://localhost:3000   # crossbit-main's dev port
```

For a local crossbit-main:

- Start it with `pnpm dev:nextjs` **from the repo root**, not `cd apps/crossmint-nextjs && pnpm dev`.
  Only the root script runs `build:libs` and `scripts/fix-cjs-star-exports.js`. Without them the
  checkout route 500s server-side with
  `export 'TEMPORAL_WORKFLOW_BUNDLE_VERSION' ... was not found in './chunk-…'`, which reaches the
  browser only as a blank 0px iframe with nothing in the console.
- Be on a branch that contains
  [crossbit-main#28481](https://github.com/Paella-Labs/crossbit-main/pull/28481) (the route rename).
  Check with `ls apps/crossmint-nextjs/src/app/sdk/unstable/`. If that lists `kyc-verification`
  instead of `identity-verification`, Standalone and Merchant request a path that 404s and the iframe
  sits at 0px with no `ready` event.

`NEXT_PUBLIC_CROSSMINT_IFRAME_BASE_URL` points the iframe at a different host from
`NEXT_PUBLIC_CROSSMINT_BASE_URL`, so you can keep sending orders to staging while the iframe comes
from a local build. Do not split them for the checkout demos: `lib/config.ts` explains that the order
and the iframe must share one environment or the `clientSecret` fails auth inside the iframe. The
pasted-inquiry path below is the exception, since it creates no order.

### Running them

crossbit-main holds `:3000`, so start this app on another port: `pnpm exec next dev -p 3006`. Use
`exec` rather than `pnpm dev`, whose `--turbopack` skips the `webpack()` hook in `next.config.ts` that
the linked SDK build needs.

Pick a pill, click **"New user (KYC)"**, set the amount to **150**, then Continue. That order matters:
both the pill and the user-type toggle reset the amount to the `$5` default.

- Any amount over `$100` triggers full KYC, and `150` is what I used. At `$100` or less the backend
  takes the light KYC path and no Persona step appears. The blue box under the amount field says which
  path the current amount takes before you press Continue.
- Persona only creates a real inquiry for buyer emails ending in `+persona-on@paella.dev`.
  crossbit-main's MSW mock (`apps/crossmint-nextjs/src/mocks/handlers.ts`,
  `isPersonaRealInquiryEmail`) hands every other email an `inq_mock_` id the Persona widget cannot
  render. `MOCK_EXTERNAL_DEPENDENCIES` gates that mock, and the dev log says which way it went
  (`✅ MSW server initialized globally`). When it is on, set this in `.env`:
  ```bash
  NEXT_PUBLIC_NEW_USER_EMAIL_TAIL=+persona-on@paella.dev
  ```
  The buyer email becomes `demos+onramp-new-user-<rand>+persona-on@paella.dev`. `NEXT_PUBLIC_*` is
  inlined at build time, so `rm -rf .next` and restart or a stale build keeps the old
  `@crossmint.com` default. Against staging I needed no tail: the inquiries there came back real.
- The backend hard-codes `demos+onramp-existing-user@crossmint.com` to skip KYC, so use "Returning
  user" only as the no-verification control. In Standalone it renders the "nothing to verify" line; in
  the other two, no KYC step appears.
- On a cold local stack the first order takes 30 to 60 seconds, because Nest bootstraps on the first
  API call, and the Persona form can take over a minute to paint. At 40 seconds the panel read
  `checkout iframe 0px`, which is also what a real failure reads; that same run had a full Persona
  form a minute later.

Standalone also accepts a pasted `inq_…`, which skips order creation. Use it to check a deployed
verification page with only a client key and no KYC-enabled project: the route takes only
`credentials`, and Persona resolves template and environment from the inquiry, so a staging inquiry
renders its sandbox form against production. To get an id, run any other demo against staging and
copy the `inquiryId` out of the create-order response.

A pass reads like this on the panel, all four confirmed on 2026-08-07:

```
                 checkout iframe   checkout src flag   identity iframe   identity iframe location
Checkout KYC               660px                none            absent                        n/a
Merchant KYC                 0px            external             660px  parent document (sibling)
Standalone                absent              absent             660px  parent document (sibling)
Pasted inquiry   same as Standalone, plus the pasted id in the iframe src and no order created
```

Events: Checkout KYC and Merchant KYC log `checkout order phase: payment status: requires-kyc`, and
Merchant adds `identity ready`; Standalone shows `identity ready` alone. React StrictMode mounts
twice in dev, so `identity ready` appears twice. `660px` is what Persona rendered on 2026-08-07, and
any non-zero height passes. The `0px` in the Merchant row is the one exact value.

`identity iframe 0px` while `identity ready` has already fired means Persona has not painted yet, not
that anything failed. Re-read the panel after another 30 seconds before you go debugging.

The phase reads `payment` while the payment *status* reads `requires-kyc`, because the verification
step renders inside the payment phase. The event log prints both for that reason: a `payment` phase on
its own is not "checkout skipped KYC".

In Merchant KYC, `checkout 660px` where you expect `0px` means each iframe is receiving the other's
`ui:height.changed`: your SDK build lost the `WindowTransport` half of #2005. Rebuild it and re-run
the two greps above.

## Using in production
1. Create production [server-side](https://docs.crossmint.com/introduction/platform/api-keys/server-side) and [client-side](https://docs.crossmint.com/introduction/platform/api-keys/client-side) API keys and set `NEXT_PUBLIC_CROSSMINT_ENV=production`.

## How it works
1. **Order Creation**: The app creates an onramp order server-side via the Crossmint Orders API using the server-side API key
2. **Embedded Checkout**: Once the order is created, pass the orderId and clientSecret information to the Crossmint's embedded checkout component, which handles:
   - KYC verification (when required)
   - Payment collection
   - Order fulfillment and delivery to the recipient wallet
