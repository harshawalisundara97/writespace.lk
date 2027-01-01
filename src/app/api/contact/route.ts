import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStoreSettings } from "@/lib/catalog/queries";
import { TOO_MANY, withinLimit } from "@/lib/security/rate-limit";
import { sendEnquiry } from "@/lib/email/enquiry";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(120),
  email: z.string().trim().email("Please enter a valid email").max(200),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  subject: z.string().trim().min(1, "Please add a subject").max(160),
  message: z.string().trim().min(10, "Please add a little more detail").max(5000),
  // Honeypot: real users leave this empty; bots tend to fill every field.
  company: z.string().max(0).optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const error = parsed.error.issues[0]?.message ?? "Please check the form and try again";
    return NextResponse.json({ ok: false, error }, { status: 400 });
  }

  const { company: _trap, phone, ...fields } = parsed.data; // a filled trap field already failed the check above
  if (!(await withinLimit("contact", fields.email))) return NextResponse.json({ ok: false, error: TOO_MANY }, { status: 429 });

  const settings = await getStoreSettings();
  const res = await sendEnquiry(
    { ...fields, phone: phone || undefined },
    settings.support_email,
  );

  if (res !== "sent") {
    return NextResponse.json(
      { ok: false, error: "We couldn't send your message, so we haven't received it. Please try again later." },
      { status: res === "failed" ? 502 : 503 },
    );
  }
  return NextResponse.json({ ok: true });
}
