"use client";

import {
  CrossmintProvider,
  CrossmintEmbeddedCheckout,
  CrossmintCheckoutProvider,
  CrossmintIdentityVerification,
  getIdentityVerificationCredentials,
  useCrossmintCheckout,
} from "@crossmint/client-sdk-react-ui";
import OnrampDeposit from "@/components/onramp-deposit";
import OnrampSuccess from "@/components/onramp-success";
import { useCrossmintOnramp } from "@/lib/useCrossmintOnramp";
import { useState, useEffect, useRef, useCallback } from "react";
import HarnessPanel, { type HarnessEvent } from "@/components/harness-panel";
import UserTypeSelector from "@/components/user-type-selector";
import DemoSelector, { type DemoMode } from "@/components/demo-selector";
import { Keypair } from "@solana/web3.js";
import type { KycCredentials } from "@/lib/types";
import {
  CROSSMINT_CLIENT_API_KEY,
  CROSSMINT_IFRAME_BASE_URL,
  RETURNING_USER_EMAIL,
  RETURNING_USER_RECIPIENT_WALLET,
  DEFAULT_AMOUNT,
} from "@/lib/config";

function CheckoutWithListener({
  orderId,
  clientSecret,
  receiptEmail,
  demoMode,
  events,
  onEvent,
  onCompleted,
}: {
  orderId: string;
  clientSecret: string;
  receiptEmail: string;
  demoMode: DemoMode;
  events: HarnessEvent[];
  onEvent: (source: string, text: string) => void;
  onCompleted: (txId?: string) => void;
}) {
  const { order } = useCrossmintCheckout();
  const onCompletedRef = useRef(onCompleted);
  onCompletedRef.current = onCompleted;

  // The credentials ride on the order that checkout already broadcasts, so there is nothing to
  // subscribe to and no state to hold. Read straight from the order rather than memoised: the
  // verification iframe derives its src from the credential values, so the fresh-but-equal object
  // each poll produces does not reload it.
  const credentials =
    demoMode === "merchant" ? getIdentityVerificationCredentials(order) : undefined;

  const phase = order?.phase;
  useEffect(() => {
    if (phase != null) onEvent("checkout", `order phase: ${phase}`);
  }, [phase, onEvent]);

  useEffect(() => {
    if (order?.phase === "completed") {
      const delivery = order.lineItems[0]?.delivery;
      const txId = delivery?.status === "completed" ? delivery.txId : undefined;
      onCompletedRef.current(txId);
    }
  }, [order]);

  return (
    <div className="max-w-[450px] w-full mx-auto">
      <CrossmintEmbeddedCheckout
        orderId={orderId}
        clientSecret={clientSecret}
        payment={{
          receiptEmail,
          crypto: { enabled: false },
          fiat: { enabled: true },
          defaultMethod: "fiat",
        }}
        {...(demoMode === "merchant"
          ? { identityVerificationHandling: "external" as const }
          : {})}
      />
      {credentials != null && (
        <div data-testid="merchant-kyc-slot" className="mt-4 border-2 border-dashed border-blue-400 p-2">
          <p className="text-xs mb-2">
            Rendered by this app, not by checkout
          </p>
          <CrossmintIdentityVerification
            credentials={credentials}
            onReady={() => {
              onEvent("identity", "ready");
              console.log("[harness] merchant KYC ready");
            }}
            onComplete={({ status }) => {
              onEvent("identity", `completed status=${status}`);
              console.log("[harness] merchant KYC complete", status);
            }}
            onCancel={() => onEvent("identity", "cancelled")}
            onError={({ retriable, reason, message }) => {
              onEvent("identity", `error reason=${reason} retriable=${retriable} ${message}`);
              console.error("[harness] merchant KYC error", message);
            }}
          />
        </div>
      )}
      <HarnessPanel events={events} expectIdentity={demoMode === "merchant"} />
    </div>
  );
}

export default function Onramp() {
  const [demoMode, setDemoMode] = useState<DemoMode>("checkout");
  const [inquiryIdInput, setInquiryIdInput] = useState("");
  const [mountedInquiryId, setMountedInquiryId] = useState<string | null>(null);
  const [events, setEvents] = useState<HarnessEvent[]>([]);

  const appendEvent = useCallback((source: string, text: string) => {
    setEvents((prev) => [...prev, { time: new Date().toLocaleTimeString(), source, text }]);
  }, []);
  const [userType, setUserType] = useState<"returning" | "new">("returning");
  const [receiptEmail, setReceiptEmail] = useState(RETURNING_USER_EMAIL);
  const [recipientWalletAddress, setRecipientWalletAddress] = useState(
    RETURNING_USER_RECIPIENT_WALLET
  );

  const [amountUsd, setAmountUsd] = useState(DEFAULT_AMOUNT);
  const [showSuccess, setShowSuccess] = useState(false);
  const [txId, setTxId] = useState<string | undefined>();

  const { order, createOrder, orderId, clientSecret, kycCredentials, resetOrder } =
    useCrossmintOnramp({
      email: receiptEmail,
      walletAddress: recipientWalletAddress,
    });

  // Standalone has no clientSecret to wait on: an order exists, or an id was pasted, or neither.
  const step2Active =
    demoMode === "standalone"
      ? orderId != null || mountedInquiryId != null
      : orderId != null && clientSecret != null;

  const standaloneCredentials: KycCredentials | null =
    mountedInquiryId != null
      ? { provider: "persona", inquiryId: mountedInquiryId }
      : kycCredentials;

  return (
    <div className="flex items-center justify-center bg-gray-50 px-6 py-12 col-span-1 lg:col-span-3">
      <div className="w-full max-w-md mt-10">
        <div className="bg-white rounded-3xl border shadow-lg overflow-hidden">
          <div className="p-6">
            <div className="flex flex-col">
              <DemoSelector
                demoMode={demoMode}
                onChange={(mode) => {
                  setDemoMode(mode);
                  setShowSuccess(false);
                  setTxId(undefined);
                  setAmountUsd(DEFAULT_AMOUNT);
                  setInquiryIdInput("");
                  setMountedInquiryId(null);
                  setEvents([]);
                  resetOrder();
                }}
              />

              <UserTypeSelector
                userType={userType}
                onUserTypeChange={(newType, email) => {
                  setUserType(newType);
                  setReceiptEmail(email);
                  if (newType === "new") {
                    const wallet = Keypair.generate();
                    setRecipientWalletAddress(wallet.publicKey.toBase58());
                  } else {
                    setRecipientWalletAddress(RETURNING_USER_RECIPIENT_WALLET);
                  }
                  setShowSuccess(false);
                  setTxId(undefined);
                  setAmountUsd(DEFAULT_AMOUNT);
                  resetOrder();
                }}
              />

              {/* Step 1: Create order */}
              {!step2Active && !showSuccess && (
                <OnrampDeposit
                  amountUsd={amountUsd}
                  setAmountUsd={setAmountUsd}
                  order={order}
                  onContinue={() => createOrder(amountUsd)}
                  userType={userType}
                >
                  {demoMode === "standalone" && (
                    <div className="mt-4 rounded-lg border border-dashed border-gray-300 p-3">
                      <p className="text-xs text-gray-600 mb-2">
                        Or mount an existing inquiry, skipping order creation. Use{" "}
                        <code>./mint-inquiry.sh</code> to get one.
                      </p>
                      <div className="flex gap-2">
                        <input
                          className="flex-1 border rounded-lg px-2 py-1 text-sm"
                          placeholder="inq_..."
                          value={inquiryIdInput}
                          onChange={(e) => setInquiryIdInput(e.target.value.trim())}
                        />
                        <button
                          type="button"
                          className="bg-black text-white rounded-full px-4 py-1 text-sm disabled:opacity-50"
                          disabled={inquiryIdInput === ""}
                          onClick={() => setMountedInquiryId(inquiryIdInput)}
                        >
                          Mount
                        </button>
                      </div>
                    </div>
                  )}
                </OnrampDeposit>
              )}

              {/* Step 2a: Standalone verification, no checkout on the page at all */}
              {step2Active && !showSuccess && demoMode === "standalone" && (
                <div className="max-w-[450px] w-full mx-auto">
                  {standaloneCredentials != null ? (
                    <CrossmintProvider
                      apiKey={CROSSMINT_CLIENT_API_KEY}
                      overrideBaseUrl={CROSSMINT_IFRAME_BASE_URL}
                    >
                      <CrossmintIdentityVerification
                        credentials={standaloneCredentials}
                        onReady={() => {
                          appendEvent("identity", "ready");
                          console.log("[harness] identity verification ready");
                        }}
                        onComplete={({ status }) => {
                          appendEvent("identity", `completed status=${status}`);
                          console.log("[harness] identity verification complete", status);
                        }}
                        onCancel={() => {
                          appendEvent("identity", "cancelled");
                          console.log("[harness] identity verification cancelled");
                        }}
                        onError={({ retriable, reason, message }) => {
                          appendEvent(
                            "identity",
                            `error reason=${reason} retriable=${retriable} ${message}`
                          );
                          console.error("[harness] identity verification error", message);
                        }}
                      />
                    </CrossmintProvider>
                  ) : (
                    <p className="text-sm text-gray-600 text-center">
                      Order came back <code>{order.status}</code> with no{" "}
                      <code>payment.preparation.kyc</code>, so there is nothing to verify. Pick
                      &quot;New user (KYC)&quot; to get an order that needs verification.
                    </p>
                  )}
                  <HarnessPanel
                    events={events}
                    expectIdentity={standaloneCredentials != null}
                  />
                </div>
              )}

              {/* Step 2b: Pay for existing order via embedded checkout */}
              {step2Active && !showSuccess && demoMode !== "standalone" && orderId && clientSecret && (
                <>
                  <div>
                    <p className="text-sm text-center">
                      Use this card to test the payment process:
                    </p>
                    <p className="text-sm font-semibold filter-green text-center">
                      4242 4242 4242 4242
                    </p>
                  </div>
                  <hr className="mt-4 mb-4" />
                  <CrossmintProvider apiKey={CROSSMINT_CLIENT_API_KEY} overrideBaseUrl={CROSSMINT_IFRAME_BASE_URL}>
                    <CrossmintCheckoutProvider>
                      <CheckoutWithListener
                        orderId={orderId}
                        clientSecret={clientSecret}
                        receiptEmail={receiptEmail}
                        demoMode={demoMode}
                        events={events}
                        onEvent={appendEvent}
                        onCompleted={(deliveryTxId) => {
                          if (deliveryTxId) setTxId(deliveryTxId);
                          setShowSuccess(true);
                        }}
                      />
                    </CrossmintCheckoutProvider>
                  </CrossmintProvider>
                </>
              )}

              {/* Step 3: Custom success screen */}
              {showSuccess && (
                <OnrampSuccess
                  totalUsd={order.totalUsd ?? amountUsd}
                  effectiveAmount={order.effectiveAmount ?? amountUsd}
                  walletAddress={recipientWalletAddress}
                  txId={txId}
                  onStartNew={() => {
                    setShowSuccess(false);
                    setTxId(undefined);
                    resetOrder();
                    setAmountUsd(DEFAULT_AMOUNT);
                    setUserType("returning");
                    setReceiptEmail(RETURNING_USER_EMAIL);
                    setRecipientWalletAddress(RETURNING_USER_RECIPIENT_WALLET);
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
