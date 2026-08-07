"use client";

import { useCallback, useState } from "react";
import type { OnrampStatus, CreateOrderResponse, KycCredentials } from "@/lib/types";
import { linkWallet, createCrossmintOrder } from "@/lib/actions";

export function useCrossmintOnramp({
  email,
  walletAddress,
}: {
  email: string;
  walletAddress: string;
}) {
  const [status, setStatus] = useState<OnrampStatus>("not-created");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [totalUsd, setTotalUsd] = useState<string | null>(null);
  const [effectiveAmount, setEffectiveAmount] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [kycCredentials, setKycCredentials] = useState<KycCredentials | null>(null);

  const createOrder = useCallback(
    async (amountUsd: string) => {
      setStatus("creating-order");

      const linkResult = await linkWallet(email, walletAddress);
      if (linkResult && "error" in linkResult) {
        setError(linkResult.error);
        setStatus("error");
        return;
      }

      const data = await createCrossmintOrder(amountUsd, email, walletAddress);

      if ("error" in data) {
        setError(data.error);
        setStatus("error");
        return;
      }

      const orderData = data as CreateOrderResponse;
      setOrderId(orderData.order.orderId);
      setClientSecret(orderData.clientSecret);
      setKycCredentials(orderData.order.payment.preparation?.kyc ?? null);

      const total = orderData.order.quote.totalPrice.amount;
      const lineItem = orderData.order.lineItems[0];
      const effective = lineItem.quote.quantityRange.lowerBound;
      setTotalUsd(total);
      setEffectiveAmount(effective);

      setStatus("awaiting-payment");
    },
    [email, walletAddress]
  );

  const resetOrder = useCallback(() => {
    setStatus("not-created");
    setOrderId(null);
    setError(null);
    setTotalUsd(null);
    setEffectiveAmount(null);
    setClientSecret(null);
    setKycCredentials(null);
  }, []);

  return {
    order: { status, error, totalUsd, effectiveAmount },
    orderId,
    clientSecret,
    kycCredentials,
    createOrder,
    resetOrder,
  } as const;
}
