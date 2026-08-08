"use client";

// Debug panel for the demos: the verification event log plus the iframe layout invariants that
// would otherwise have to be checked by hand in devtools. Not something to copy into a real
// integration.
import { useEffect, useState } from "react";

export type HarnessEvent = { time: string; source: string; text: string };

const CHECKOUT_IFRAME_ID = "crossmint-embedded-checkout.iframe";
const IDENTITY_IFRAME_ID = "crossmint-identity-verification.iframe";

type IframeState = {
  checkoutHeight: number | null;
  checkoutFlag: boolean | null;
  identityHeight: number | null;
  identityPresent: boolean;
};

const EMPTY: IframeState = {
  checkoutHeight: null,
  checkoutFlag: null,
  identityHeight: null,
  identityPresent: false,
};

function readIframeState(): IframeState {
  const checkout = document.getElementById(CHECKOUT_IFRAME_ID) as HTMLIFrameElement | null;
  const identity = document.getElementById(IDENTITY_IFRAME_ID) as HTMLIFrameElement | null;
  return {
    checkoutHeight: checkout ? Math.round(checkout.getBoundingClientRect().height) : null,
    checkoutFlag: checkout ? checkout.src.includes("identityVerificationHandling=external") : null,
    identityHeight: identity ? Math.round(identity.getBoundingClientRect().height) : null,
    identityPresent: identity != null,
  };
}

export default function HarnessPanel({
  events,
  expectIdentity,
}: {
  events: HarnessEvent[];
  expectIdentity: boolean;
}) {
  const [state, setState] = useState<IframeState>(EMPTY);

  // Polled rather than driven off postMessage: what matters is what the DOM settled on, which is
  // what regressed when two same-origin iframes overwrote each other's height.
  useEffect(() => {
    setState(readIframeState());
    const id = setInterval(() => setState(readIframeState()), 500);
    return () => clearInterval(id);
  }, []);

  const rows: [string, string][] = [
    ["checkout iframe", state.checkoutHeight == null ? "absent" : `${state.checkoutHeight}px`],
    [
      "checkout src flag",
      state.checkoutFlag == null ? "absent" : state.checkoutFlag ? "external" : "none",
    ],
    ["identity iframe", state.identityHeight == null ? "absent" : `${state.identityHeight}px`],
    [
      "identity iframe location",
      state.identityPresent
        ? "parent document (sibling)"
        : expectIdentity
          ? "EXPECTED, NOT IN PARENT DOCUMENT"
          : "n/a",
    ],
  ];

  return (
    <div className="mt-4 rounded-lg bg-gray-900 text-gray-100 text-xs font-mono p-3">
      <p className="text-gray-400 mb-1">state</p>
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <span className="text-gray-400">{label}</span>
          <span>{value}</span>
        </div>
      ))}
      <p className="text-gray-400 mt-3 mb-1">events</p>
      {events.length === 0 ? (
        <p className="text-gray-500">(none yet)</p>
      ) : (
        events.map((e, i) => (
          <div key={`${e.time}-${i}`} className="flex gap-2">
            <span className="text-gray-500">{e.time}</span>
            <span className="text-gray-400">{e.source}</span>
            <span>{e.text}</span>
          </div>
        ))
      )}
    </div>
  );
}
