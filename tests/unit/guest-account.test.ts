import { describe, expect, it } from "vitest";
import { canOfferGuestAccount, signUpOutcome } from "@/lib/auth/guest-account";

describe("canOfferGuestAccount", () => {
  it("offers only to signed-out shoppers on unlinked orders with an email", () => {
    expect(canOfferGuestAccount({ customer_id: null, email: "a@b.lk" }, false)).toBe(true);
    expect(canOfferGuestAccount({ customer_id: null, email: "a@b.lk" }, true)).toBe(false);
    expect(canOfferGuestAccount({ customer_id: "u1", email: "a@b.lk" }, false)).toBe(false);
    expect(canOfferGuestAccount({ customer_id: null, email: "  " }, false)).toBe(false);
    expect(canOfferGuestAccount({ customer_id: null, email: null }, false)).toBe(false);
  });
});

describe("signUpOutcome", () => {
  it("signed in when a session comes back (confirmations off)", () => {
    expect(signUpOutcome({ error: null, user: { identities: [{}] }, session: {} })).toEqual({ ok: true, state: "signed_in" });
  });
  it("asks to verify when no session (confirmations on)", () => {
    expect(signUpOutcome({ error: null, user: { identities: [{}] }, session: null })).toEqual({ ok: true, state: "verify" });
  });
  it("detects an existing account from the error or from empty identities", () => {
    expect(signUpOutcome({ error: { message: "User already registered", code: "user_already_exists" }, user: null, session: null }).state).toBe("exists");
    expect(signUpOutcome({ error: { message: "User already registered" }, user: null, session: null }).state).toBe("exists");
    expect(signUpOutcome({ error: null, user: { identities: [] }, session: null }).state).toBe("exists");
  });
  it("passes other errors through", () => {
    expect(signUpOutcome({ error: { message: "Password should be stronger" }, user: null, session: null }))
      .toEqual({ ok: false, state: "error", error: "Password should be stronger" });
  });
});
