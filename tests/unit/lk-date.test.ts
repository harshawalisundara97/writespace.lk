import { describe, it, expect } from "vitest";
import { formatLkDate, formatLkDateTime, lkFormat } from "@/lib/format/date";

// 2026-11-27T17:15:07Z is 22:45:07 in Sri Lanka (UTC+5:30), whatever zone the test runner uses.
const ISO = "2026-11-27T17:15:07Z";

describe("Sri Lanka date formatting", () => {
  it("shows Asia/Colombo time for a UTC timestamp", () => {
    expect(formatLkDateTime(ISO)).toBe("27/11/2026, 22:45:07");
    expect(formatLkDate(ISO)).toBe("27/11/2026");
  });
  it("rolls the date over when Colombo is already on the next day", () => {
    expect(formatLkDate("2026-11-27T19:00:00Z")).toBe("28/11/2026");
  });
  it("matches what the tracking page format produces", () => {
    const track = lkFormat({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(ISO));
    expect(track).toContain("22:45");
  });
});
