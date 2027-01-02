// Is online payment really available? Only when a gateway is named in
// PAYMENT_PROVIDER and every key it needs is present. Anything less means
// cash on delivery only: checkout hides online payment and the server refuses it.

type Env = Record<string, string | undefined>;

export function isOnlinePaymentReady(env: Env = process.env): boolean {
  // Test keys would let people "pay" with fake cards, so they never count on the live site.
  const live = env.VERCEL_ENV === "production";
  switch ((env.PAYMENT_PROVIDER ?? "").trim().toLowerCase()) {
    case "stripe": {
      const keys = [env.STRIPE_SECRET_KEY, env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY];
      if (!env.STRIPE_WEBHOOK_SECRET || keys.some((k) => !k)) return false;
      return !(live && keys.some((k) => k!.includes("_test_")));
    }
    case "payhere":
      if (!env.PAYHERE_MERCHANT_ID || !env.PAYHERE_MERCHANT_SECRET) return false;
      return !(live && env.PAYHERE_SANDBOX !== "false");
    default:
      return false;
  }
}
