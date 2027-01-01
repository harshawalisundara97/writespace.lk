import { ResetPasswordForm } from "@/components/auth/reset-password-form";
export const metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" as const };
export default function ResetPasswordPage() {
  return <div className="ws-container py-20"><ResetPasswordForm /></div>;
}
