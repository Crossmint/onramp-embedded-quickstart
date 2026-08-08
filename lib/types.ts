export type OnrampStatus =
  | "not-created"
  | "creating-order"
  | "awaiting-payment"
  | "error";

export type OnrampOrder = {
  status: OnrampStatus;
  error: string | null;
  totalUsd: string | null;
  effectiveAmount: string | null;
};

// Derived rather than hand-copied: react-ui exports the helper but not its credentials type, and
// deriving it keeps this correct when the SDK adds a provider or a field.
import type { getIdentityVerificationCredentials } from "@crossmint/client-sdk-react-ui";

export type KycCredentials = NonNullable<ReturnType<typeof getIdentityVerificationCredentials>>;

// API Response Types

export type CreateOrderResponse = {
  clientSecret: string;
  order: {
    orderId: string;
    payment: {
      status: string;
      preparation?: {
        kyc?: KycCredentials;
      };
    };
    lineItems: Array<{
      quote: {
        totalPrice: {
          amount: string;
        };
        quantityRange: {
          lowerBound: string;
          upperBound: string;
        };
      };
    }>;
    quote: {
      totalPrice: {
        amount: string;
      };
    };
  };
};

export type ApiErrorResponse = {
  error: string;
  details?: unknown;
};
