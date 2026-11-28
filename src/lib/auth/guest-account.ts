// Guest -> account (CUST-04): pure rules, kept apart from the server action for unit tests.

/** Offer "save your details" only to a signed-out shopper on an order not yet linked to an account. */
export function canOfferGuestAccount(
  order: { customer_id: string | null; email: string | null | undefined },
  signedIn: boolean,
): boolean {
  return !signedIn && order.customer_id === null && Boolean(order.email?.trim());
}

export type GuestSignUpOutcome =
  | { ok: true; state: "signed_in" | "verify" }
  | { ok: false; state: "exists" | "error"; error: string };

interface SignUpResult {
  error: { message: string; code?: string } | null;
  user: { identities?: unknown[] | null } | null;
  session: unknown | null;
}

// Supabase signals an existing account two ways: an explicit error when email confirmations are
// off, or (confirmations on, to avoid account enumeration) a user with no identities and no email sent.
export function signUpOutcome({ error, user, session }: SignUpResult): GuestSignUpOutcome {
  if (error) {
    const exists = error.code === "user_already_exists" || /already (been )?registered/i.test(error.message);
    return exists
      ? { ok: false, state: "exists", error: "You already have an account with this email — sign in to see this order." }
      : { ok: false, state: "error", error: error.message };
  }
  if (user && Array.isArray(user.identities) && user.identities.length === 0) {
    return { ok: false, state: "exists", error: "You already have an account with this email — sign in to see this order." };
  }
  return { ok: true, state: session ? "signed_in" : "verify" };
}
