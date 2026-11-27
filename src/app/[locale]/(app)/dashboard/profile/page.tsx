import { ProfileForm } from "@/components/forms/profile-form";
import { resolveLocale } from "@/lib/i18n";
import { requireUser } from "@/lib/session";

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const user = await requireUser(locale, `/${locale}/dashboard/profile`);
  return (
    <div className="max-w-xl">
      <h1 className="section-title">{locale === "bn" ? "প্রোফাইল" : "Profile"}</h1>
      <div className="mt-6">
        <ProfileForm
          locale={locale}
          user={{
            name: user.name,
            email: user.email,
            certificateName: user.certificateName ?? "",
            phone: user.phone ?? "",
            company: user.company ?? "",
            handle: user.handle ?? "",
            leaderboardOptIn: user.leaderboardOptIn,
            isPublicProfile: user.isPublicProfile,
          }}
        />
      </div>
    </div>
  );
}
