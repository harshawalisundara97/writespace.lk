import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createFakeDb, type FakeCall, type Responder } from "./helpers/fake-db";

const h = vi.hoisted(() => ({
  responder: null as unknown as Responder,
  calls: [] as FakeCall[],
  perm: vi.fn(async (_p: string): Promise<{ ok: true; ctx: unknown } | { ok: false; error: string }> => ({ ok: true, ctx: { userId: "admin-1", role: "admin", permissions: [] } })),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/guards", () => ({ checkPerm: h.perm }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => {
    const { db, calls } = createFakeDb((c) => h.responder(c));
    h.calls = calls;
    return db;
  },
}));

import { saveSynonym, deleteSynonym, dismissSearchMiss } from "@/lib/admin/search-actions";

const of = (table: string, op?: FakeCall["op"]) => h.calls.filter((c) => c.table === table && (!op || c.op === op));
const ID = "11111111-1111-4111-8111-111111111111";

const env = { ...process.env };
beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon";
  h.responder = (c) => (c.table === "search_synonyms" && c.op !== "delete" ? { data: { id: ID } } : { data: null });
  h.calls = [];
  vi.clearAllMocks();
});
afterEach(() => { process.env = { ...env }; });

describe("saveSynonym", () => {
  it("normalises, de-duplicates, inserts, clears the miss and audits", async () => {
    const res = await saveSynonym({ term: "  CR Book ", alternatives: ["Notebook", " notebook", "", "exercise book"] });
    expect(res).toEqual({ ok: true, id: ID });
    expect(of("search_synonyms", "insert")[0].payload).toEqual({ term: "cr book", alternatives: ["notebook", "exercise book"] });
    expect(of("search_misses", "delete")[0].filters).toEqual([["term", "cr book"]]);
    expect(of("audit_logs", "insert")[0].payload).toMatchObject({ actor: "admin-1", action: "search_synonym.create", entity_id: ID });
  });
  it("updates by id", async () => {
    await saveSynonym({ id: ID, term: "rubber", alternatives: ["eraser"] });
    expect(of("search_synonyms", "update")[0].filters).toEqual([["id", ID]]);
    expect(of("audit_logs", "insert")[0].payload).toMatchObject({ action: "search_synonym.update" });
  });
  it("rejects empty word, no alternatives, or self-reference without touching the DB", async () => {
    expect((await saveSynonym({ term: " ", alternatives: ["x"] })).ok).toBe(false);
    expect((await saveSynonym({ term: "pen", alternatives: [" ", ""] })).ok).toBe(false);
    expect((await saveSynonym({ term: "pen", alternatives: ["Pen"] })).ok).toBe(false);
    expect(h.calls).toHaveLength(0);
  });
  it("reports a duplicate word clearly", async () => {
    h.responder = (c) => (c.table === "search_synonyms" ? { data: null, error: { message: "dup", code: "23505" } as { message: string } } : { data: null });
    expect(await saveSynonym({ term: "pen", alternatives: ["biro"] })).toEqual({ ok: false, error: "That word already has synonyms — edit it instead" });
    expect(of("audit_logs")).toHaveLength(0);
  });
  it("is a no-op with a message in demo mode", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect((await saveSynonym({ term: "pen", alternatives: ["biro"] })).ok).toBe(false);
    expect(h.calls).toHaveLength(0);
  });
});

describe("deleteSynonym / dismissSearchMiss", () => {
  it("deletes and audits", async () => {
    expect(await deleteSynonym(ID)).toEqual({ ok: true });
    expect(of("search_synonyms", "delete")[0].filters).toEqual([["id", ID]]);
    expect(of("audit_logs", "insert")[0].payload).toMatchObject({ action: "search_synonym.delete", entity_id: ID });
    expect(await dismissSearchMiss(" School  Bag ")).toEqual({ ok: true });
    expect(of("search_misses", "delete")[0].filters).toEqual([["term", "school bag"]]);
    expect(of("audit_logs", "insert")[0].payload).toMatchObject({ action: "search_miss.dismiss", entity_id: "school bag" });
  });
  it("refuses without permission and checks products:write", async () => {
    h.perm.mockResolvedValueOnce({ ok: false, error: "no perm" });
    expect(await deleteSynonym(ID)).toEqual({ ok: false, error: "no perm" });
    await dismissSearchMiss("x y");
    expect(h.perm.mock.calls.map((c) => c[0])).toEqual(["products:write", "products:write"]);
  });
});
