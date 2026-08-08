"use client";

// Debug panel for the demos: the verification event log plus the iframe layout invariants that
// would otherwise have to be checked by hand in devtools. Not something to copy into a real
// integration.
import { useEffect, useState } from "react";

export type HarnessEvent = { time: string; source: string; text: string };

const CHECKOUT_IFRAME_ID = "crossmint-embedded-checkout.iframe";
const IDENTITY_IFRAME_ID = "crossmint-identity-verification.iframe";

export default function HarnessPanel({
  events,
  expectIdentity,
}: {
  events: HarnessEvent[];
  expectIdentity: boolean;
}) {
  const [rows, setRows] = useState<[string, string][]>([]);

  // Read in the effect, never during render: `document` is absent during SSR. Polled rather than
  // driven off postMessage, because what matters is what the DOM settled on, which is what
  // regressed when two same-origin iframes overwrote each other's height.
  useEffect(() => {
    const read = () => {
      const checkout = document.getElementById(CHECKOUT_IFRAME_ID) as HTMLIFrameElement | null;
      const identity = document.getElementById(IDENTITY_IFRAME_ID) as HTMLIFrameElement | null;
      const px = (el: HTMLIFrameElement | null) =>
        el ? `${Math.round(el.getBoundingClientRect().height)}px` : "absent";
      setRows([
        ["checkout iframe", px(checkout)],
        [
          "checkout src flag",
          checkout
            ? checkout.src.includes("identityVerificationHandling=external")
              ? "external"
              : "none"
            : "absent",
        ],
        ["identity iframe", px(identity)],
        [
          "identity iframe location",
          identity
            ? "parent document (sibling)"
            : expectIdentity
              ? "EXPECTED, NOT IN PARENT DOCUMENT"
              : "n/a",
        ],
      ]);
    };
    read();
    const timer = setInterval(read, 500);
    return () => clearInterval(timer);
  }, [expectIdentity]);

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
