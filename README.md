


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

By default checkout renders identity verification inside its own iframe. Pass
`identityVerificationHandling="external"` and it renders nothing for that step, leaving you to
mount the verification widget wherever your layout wants it.

This branch ships three demos behind a picker at the top of the widget, so you can flip between
them at runtime with no restart. See "Trying the three demos" below.

```tsx
const { order } = useCrossmintCheckout();
const credentials = getIdentityVerificationCredentials(order);

<CrossmintEmbeddedCheckout orderId={orderId} identityVerificationHandling="external" payment={...} />
{credentials != null && (
  <CrossmintIdentityVerification credentials={credentials} onComplete={...} />
)}
```

The credentials arrive on the order that checkout already broadcasts, so there is no extra event to
subscribe to and no state to hold. Two things to know when you build on this:

- Key your widget off the credentials, not the order object. Checkout polls the order every 3s and
  re-broadcasts a fresh object each tick, so a `useEffect([order])` remounts the verification widget
  mid-flow. Rendering straight from `getIdentityVerificationCredentials(order)` is safe, because the
  widget derives its iframe `src` from the credential values.
- Once verification goes to manual review, checkout stops polling and the buyer is told they will
  hear by email. Your last order update for that buyer is the one reporting `manual-kyc`. Poll
  `GET /orders/{orderId}` yourself with the `orderClientSecret` from `useCrossmintCheckout()` if you
  need the outcome live.

## Trying the three demos

| Picker pill | Renders | What it exercises |
|---|---|---|
| Checkout KYC | embedded checkout, no extra prop | checkout rendering the verification step itself |
| Merchant KYC | checkout with `identityVerificationHandling="external"` plus this app's own slot | the merchant escape hatch above |
| Standalone | `CrossmintIdentityVerification` alone, no checkout on the page | the hosted `/sdk/unstable/identity-verification` route |

A debug panel under the widget shows the verification events and the iframe layout invariants
(heights, whether the verification iframe is a sibling or nested, which flag is on the checkout
`src`), so a passing run is visible without opening devtools.

### Setup, in order

**1. Nothing here works against the published SDK yet.** `@crossmint/client-sdk-react-ui@4.4.0` has
`CrossmintIdentityVerification`, but `identityVerificationHandling` and
`getIdentityVerificationCredentials` are both still on the open PR
[crossmint-sdk#2005](https://github.com/Crossmint/crossmint-sdk/pull/2005), and the renamed route is
on [#2011](https://github.com/Crossmint/crossmint-sdk/pull/2011). Build a local SDK with both:

```bash
cd <path-to>/crossmint-sdk
git fetch origin main
git switch -c kyc-demo-integration origin/main
git merge --no-edit origin/angel/kyc-external-handling   # #2005
git merge --no-edit origin/angel/eng4-337-route-path     # #2011
pnpm turbo build --filter @crossmint/client-sdk-base \
                 --filter @crossmint/client-sdk-window \
                 --filter @crossmint/client-sdk-react-ui
```

Both merges were clean as of 2026-08-07. Then point this app at that build, using **your** path:

```jsonc
// package.json — do not commit this, the path is machine-specific
"pnpm": {
  "overrides": {
    "@crossmint/client-sdk-react-ui": "link:<path-to>/crossmint-sdk/packages/client/ui/react-ui"
  }
}
```

```bash
pnpm install
```

Rebuild those three SDK packages after any SDK change: this app consumes `dist` through the link, so
a stale build fails silently in the browser rather than at compile time.

**2. Point it at a Crossmint deployment that understands the flag.** Against one that does not, the
query parameter is stripped, checkout renders its own verification step anyway, and the buyer sees
two widgets driving the same inquiry. For a local crossbit-main:

- Start it with `pnpm dev:nextjs` **from the repo root**, not `cd apps/crossmint-nextjs && pnpm dev`.
  Only the root script runs `build:libs` and `scripts/fix-cjs-star-exports.js`; without them the
  checkout iframe 500s server-side and shows up as a blank 0px iframe with nothing in the console.
- Be on a branch that contains
  [crossbit-main#28481](https://github.com/Paella-Labs/crossbit-main/pull/28481) (the route rename).
  Check with `ls apps/crossmint-nextjs/src/app/sdk/unstable/`: if it says `kyc-verification` rather
  than `identity-verification`, the Standalone and Merchant demos will request a path that 404s and
  the iframe will sit at 0px with no `ready` event.

`NEXT_PUBLIC_CROSSMINT_IFRAME_BASE_URL` points the iframe at a checkout build independently of
`NEXT_PUBLIC_CROSSMINT_BASE_URL`, so orders can keep going to staging while the iframe is local or
production.

### Running them

Pick a pill, click **"New user (KYC)"**, set the amount to **150**, then Continue.

- `150` matters: at or below `$100` the light KYC path applies and no Persona step appears at all.
- The buyer email tail decides whether Persona is real. Against a local crossbit-main, its MSW mock
  returns an unrenderable `inq_mock_` id for every email except ones ending in
  `+persona-on@paella.dev`. Set `NEXT_PUBLIC_NEW_USER_EMAIL_TAIL` to that. Staging and production
  need no tail, every inquiry there is already real.
- "Returning user" is hard-coded server-side to skip KYC, so it is only useful as the
  no-verification control.
- Be patient. On a cold local stack the first order takes 30 to 60 seconds and the Persona form can
  take over a minute to paint. A panel read too early looks exactly like a failure.

Standalone also accepts a pasted `inq_…`, which skips order creation entirely. That is how to check
a deployed verification page without keys or a KYC-enabled project: the route takes only
`credentials`, and Persona resolves template and environment from the inquiry itself, so a staging
inquiry renders its sandbox form against production.

What a pass looks like, all four confirmed on 2026-08-07:

```
Checkout KYC    checkout 660px  flag none      identity absent  events: order phase: payment
Merchant KYC    checkout   0px  flag external  identity  660px  events: order phase: payment, identity ready
Standalone      checkout absent flag absent    identity  660px  events: identity ready
Pasted inquiry  same as Standalone, with the pasted id in the iframe src, and no order created
```

The phase reads `payment`, not `requires-kyc`. The order's payment *status* is `requires-kyc`, but
the phase checkout broadcasts to the parent is `payment` and the verification step renders inside it,
so a `payment` phase does not mean KYC was skipped.

In Merchant KYC, `checkout 660px` instead of `0px` means the two same-origin iframes are receiving
each other's `ui:height.changed` and the SDK build is missing the `WindowTransport` half of #2005.

## Using in production
1. Create production [server-side](https://docs.crossmint.com/introduction/platform/api-keys/server-side) and [client-side](https://docs.crossmint.com/introduction/platform/api-keys/client-side) API keys and set `NEXT_PUBLIC_CROSSMINT_ENV=production`.

## How it works
1. **Order Creation**: The app creates an onramp order server-side via the Crossmint Orders API using the server-side API key
2. **Embedded Checkout**: Once the order is created, pass the orderId and clientSecret information to the Crossmint's embedded checkout component, which handles:
   - KYC verification (when required)
   - Payment collection
   - Order fulfillment and delivery to the recipient wallet
