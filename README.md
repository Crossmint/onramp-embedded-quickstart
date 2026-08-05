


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

Run this branch's version with `NEXT_PUBLIC_KYC_MODE=merchant`, then pick "New user (KYC)".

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

### Requirements

This needs an unreleased version of `@crossmint/client-sdk-react-ui`, so it will not build against
the `4.2.0` this repo pins. Link a local build of the SDK until the release ships. It also needs a
Crossmint deployment that understands the flag: against one that does not, the query parameter is
stripped, checkout renders its own verification step, and the buyer sees two widgets driving the
same inquiry.

Point the iframe at a local checkout build with `NEXT_PUBLIC_CROSSMINT_IFRAME_BASE_URL`, which is
independent of `NEXT_PUBLIC_CROSSMINT_BASE_URL` so your orders can keep going to staging.

## Using in production
1. Create production [server-side](https://docs.crossmint.com/introduction/platform/api-keys/server-side) and [client-side](https://docs.crossmint.com/introduction/platform/api-keys/client-side) API keys and set `NEXT_PUBLIC_CROSSMINT_ENV=production`.

## How it works
1. **Order Creation**: The app creates an onramp order server-side via the Crossmint Orders API using the server-side API key
2. **Embedded Checkout**: Once the order is created, pass the orderId and clientSecret information to the Crossmint's embedded checkout component, which handles:
   - KYC verification (when required)
   - Payment collection
   - Order fulfillment and delivery to the recipient wallet
