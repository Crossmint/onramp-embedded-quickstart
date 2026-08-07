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

// Mirrors the SDK's IdentityVerificationCredentials. Declared locally because react-ui exports
// the getIdentityVerificationCredentials value but not this type.
export type KycCredentials = {
  provider: "persona";
  inquiryId: string;
  sessionToken?: string;
};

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
