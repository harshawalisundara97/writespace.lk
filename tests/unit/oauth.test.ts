import { describe, expect, it } from "vitest";
import { DEFAULT_AFTER_SIGN_IN, isGoogleAuthEnabled, nameFromMetadata, oauthCallbackUrl, safeNextPath } from "@/lib/auth/oauth";
import { planCartMerge } from "@/lib/cart/merge";

describe("safeNextPath", () => {
  it("keeps same-site relative paths", () => {
    expect(safeNextPath("/checkout")).toBe("/checkout");
    expect(safeNextPath("/account/orders?x=1")).toBe("/account/orders?x=1");
  });
  it("falls back for missing, absolute, protocol-relative and tricky values", () => {
    for (const bad of [null, undefined, "", "https://evil.com", "//evil.com", "/\\evil.com", "evil.com", "javascript:alert(1)", "/a\nb", "/auth/callback?next=/x"]) {
      expect(safeNextPath(bad)).toBe(DEFAULT_AFTER_SIGN_IN);
    }
  });
});

describe("oauthCallbackUrl", () => {
  it("adds next only when it differs from the default", () => {
    expect(oauthCallbackUrl("http://localhost:3000", "/checkout")).toBe("http://localhost:3000/auth/callback?next=%2Fcheckout");
    expect(oauthCallbackUrl("https://writespace.lk", "")).toBe("https://writespace.lk/auth/callback");
    expect(oauthCallbackUrl("https://writespace.lk", "https://evil.com")).toBe("https://writespace.lk/auth/callback");
  });
});

describe("isGoogleAuthEnabled", () => {
  const sb = { NEXT_PUBLIC_SUPABASE_URL: "http://x", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" };
  it("needs Supabase and the flag", () => {
    expect(isGoogleAuthEnabled({ ...sb, NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: "1" })).toBe(true);
    expect(isGoogleAuthEnabled({ ...sb, NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: "true" })).toBe(true);
    expect(isGoogleAuthEnabled({ ...sb })).toBe(false);
    expect(isGoogleAuthEnabled({ ...sb, NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: "0" })).toBe(false);
    expect(isGoogleAuthEnabled({ NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: "1" })).toBe(false); // demo mode
  });
});

describe("nameFromMetadata", () => {
  it("prefers full_name, then name; trims; ignores blanks", () => {
    expect(nameFromMetadata({ full_name: " Nimal Perera ", name: "N" })).toBe("Nimal Perera");
    expect(nameFromMetadata({ full_name: "  ", name: "Kumari" })).toBe("Kumari");
    expect(nameFromMetadata({ avatar_url: "x" })).toBeNull();
    expect(nameFromMetadata(null)).toBeNull();
    expect(nameFromMetadata({ full_name: "a".repeat(300) })?.length).toBe(120);
  });
});

describe("planCartMerge", () => {
  it("adds new guest lines and raises to the larger quantity, never lowers", () => {
    const account = [{ variant_id: "a", quantity: 2 }, { variant_id: "b", quantity: 5 }];
    const guest = [{ variant_id: "a", quantity: 3 }, { variant_id: "b", quantity: 1 }, { variant_id: "c", quantity: 1 }, { variant_id: "d", quantity: 0 }];
    expect(planCartMerge(account, guest)).toEqual([{ variant_id: "a", quantity: 3 }, { variant_id: "c", quantity: 1 }]);
  });
  it("empty guest cart changes nothing", () => {
    expect(planCartMerge([{ variant_id: "a", quantity: 1 }], [])).toEqual([]);
  });
});
