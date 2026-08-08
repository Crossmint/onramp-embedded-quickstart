"use client";

// Picks which identity verification demo the app runs. See "Trying the three demos" in the README.
import Tooltip from "@/components/tooltip";

export type DemoMode = "checkout" | "merchant" | "standalone";

const DEMOS: { mode: DemoMode; label: string; tip: string }[] = [
  {
    mode: "checkout",
    label: "Checkout KYC",
    tip: "Embedded checkout renders the identity verification step itself, inside its own iframe.",
  },
  {
    mode: "merchant",
    label: "Merchant KYC",
    tip: 'Checkout suppresses its step with identityVerificationHandling="external" and this app mounts CrossmintIdentityVerification in its own slot.',
  },
  {
    mode: "standalone",
    label: "Standalone",
    tip: "No checkout at all: CrossmintIdentityVerification on its own, pointed at the hosted identity-verification route.",
  },
];

export default function DemoSelector({
  demoMode,
  onChange,
}: {
  demoMode: DemoMode;
  onChange: (mode: DemoMode) => void;
}) {
  return (
    <div className="flex items-center gap-2 bg-gray-100 rounded-xl p-1 mb-4">
      {DEMOS.map(({ mode, label, tip }) => (
        <Tooltip key={mode} content={tip} className="flex-1">
          <button
            type="button"
            className={`w-full px-3 py-2 rounded-lg text-sm text-center ${
              demoMode === mode ? "bg-white shadow-sm" : "text-gray-600"
            }`}
            onClick={() => {
              if (demoMode !== mode) onChange(mode);
            }}
          >
            {label}
          </button>
        </Tooltip>
      ))}
    </div>
  );
}
