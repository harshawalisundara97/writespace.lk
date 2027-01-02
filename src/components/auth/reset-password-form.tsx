"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { newPasswordSchema, resetTokenFromHash } from "@/lib/auth/password-reset";
import { resetPassword } from "@/lib/auth/reset-actions";

const onHashChange = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const FIELD = "h-11 w-full rounded-xl border border-line bg-paper px-3 outline-none focus:ring-2 focus:ring-brand/30";

export function ResetPasswordForm() {
  const router = useRouter();
  // null while the server renders, because only the browser can see the part after #.
  const hash = useSyncExternalStore(onHashChange, () => window.location.hash, () => null);
  const token = hash === null ? null : resetTokenFromHash(hash);
  const [error, setError] = useState<string | null>(null);
  const [badLink, setBadLink] = useState<{ hash: string | null; message: string } | null>(null);
  const [pending, start] = useTransition();

  const linkError =
    badLink && badLink.hash === hash ? badLink.message
    : hash !== null && !token ? "This reset link isn't complete or isn't valid. Please request a new one."
    : null;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const input = { password: String(fd.get("password") ?? ""), confirm: String(fd.get("confirm") ?? "") };
    const parsed = newPasswordSchema.safeParse(input);
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    if (!token) return;
    start(async () => {
      try {
        const res = await resetPassword({ token, ...input });
        if (res.ok) { router.replace("/login?reset=1"); return; }
        if (res.link) setBadLink({ hash, message: res.error ?? "Please request a new link." });
        else setError(res.error ?? "Something went wrong");
      } catch {
        setError("Something went wrong. Please check your connection and try again.");
      }
    });
  }

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-md">
      <h1 className="font-display text-3xl font-semibold">Choose a new password</h1>
      {linkError ? (
        <>
          <p role="alert" className="mt-6 rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent">{linkError}</p>
          <Link href="/forgot-password" className="mt-4 block"><Button size="lg" className="w-full">Request a new link</Button></Link>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-ink-soft">Use at least 8 characters. You&apos;ll be signed out on all your devices.</p>
          <form method="post" onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm text-ink-soft">New password</span>
              <input name="password" type="password" autoComplete="new-password" required minLength={8} className={FIELD} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-ink-soft">Confirm new password</span>
              <input name="confirm" type="password" autoComplete="new-password" required className={FIELD} />
            </label>
            {error && <p role="alert" className="text-sm text-accent">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={pending || !token}>{pending ? "Saving…" : "Save new password"}</Button>
          </form>
        </>
      )}
      <p className="mt-4 text-center text-sm text-ink-soft"><Link href="/login" className="text-accent hover:underline">Back to sign in</Link></p>
    </motion.div>
  );
}
