import { getCurrentUser } from "@/lib/auth/user";
import { getMyNotificationPrefs } from "@/lib/account/notification-queries";
import { ProfileForm } from "@/components/account/profile-form";
import { NotificationPrefsForm } from "@/components/account/notification-prefs-form";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const [user, prefs] = await Promise.all([getCurrentUser(), getMyNotificationPrefs()]);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">Profile &amp; settings</h1>
        <p className="mt-1 text-sm text-ink-soft">Update the details we use for your orders.</p>
      </div>
      <ProfileForm email={user.email} fullName={user.full_name} phone={user.phone} />
      <section aria-labelledby="notif-h" className="space-y-4 border-t border-line pt-6">
        <div>
          <h2 id="notif-h" className="font-display text-xl font-semibold">Notifications</h2>
          <p className="mt-1 text-sm text-ink-soft">Choose what we send you. Order emails are always sent.</p>
        </div>
        <NotificationPrefsForm initial={prefs} hasPhone={Boolean(user.phone?.trim())} />
      </section>
    </div>
  );
}
