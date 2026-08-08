// Environment

export const CROSSMINT_ENV = process.env.NEXT_PUBLIC_CROSSMINT_ENV || "staging";

export const CROSSMINT_CLIENT_API_KEY = (() => {
  const value = process.env.NEXT_PUBLIC_CROSSMINT_CLIENT_SIDE_API_KEY;
  if (value == null) throw new Error("NEXT_PUBLIC_CROSSMINT_CLIENT_SIDE_API_KEY is not set");
  return value;
})();

// Override to point the server-side order and user calls at another backend. The order and the
// checkout iframe must share one environment, or the order's clientSecret fails auth in the iframe.
// `||` rather than `??`: .env.template ships these keys blank, and Next hands an empty string
// through, which would make the fetch URL relative and throw.
export const CROSSMINT_BASE_URL =
  process.env.NEXT_PUBLIC_CROSSMINT_BASE_URL ||
  (CROSSMINT_ENV === "production" ? "https://www.crossmint.com" : "https://staging.crossmint.com");

// Where the embedded checkout iframe is served from, separately from the API calls above. Set this
// alone to run the iframe against a local checkout build while orders keep going to staging.
export const CROSSMINT_IFRAME_BASE_URL =
  process.env.NEXT_PUBLIC_CROSSMINT_IFRAME_BASE_URL || CROSSMINT_BASE_URL;

// Demo constants

export const RETURNING_USER_EMAIL = "demos+onramp-existing-user@crossmint.com";
export const RETURNING_USER_RECIPIENT_WALLET = "GBmPTj6S4vvLV4xpYpRce1nnbR3NPyQUT4ZzxgPWt2aS";
export const DEFAULT_AMOUNT = "5.00";
export const LIGHT_KYC_THRESHOLD_USD = 100;
