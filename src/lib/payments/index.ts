import "server-only";
import type { PaymentProvider } from "./provider";
import { stripeProvider } from "./stripe";
import { payhereProvider } from "./payhere";

export function getPaymentProvider(): PaymentProvider {
  const name = (process.env.PAYMENT_PROVIDER ?? "stripe").toLowerCase();
  switch (name) {
    case "payhere": return payhereProvider;
    case "stripe":
    default: return stripeProvider;
  }
}

/** The provider a stored payment was taken with (payments.provider); null if unknown. */
export function paymentProviderByName(name: string | null | undefined): PaymentProvider | null {
  switch ((name ?? "").toLowerCase()) {
    case "payhere": return payhereProvider;
    case "stripe": return stripeProvider;
    default: return null;
  }
}

export * from "./provider";
