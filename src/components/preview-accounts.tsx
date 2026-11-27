import { PreviewLink } from "@/components/preview-link";
import { PREVIEW, previewAccounts } from "@/lib/preview";

/** One-click sample logins on the sign-in page. Only in UI preview, so never on the live site. */
export function PreviewAccounts({ signedInAs }: { signedInAs?: string }) {
  if (!PREVIEW) return null;
  return (
    <section aria-labelledby="preview-accounts" className="mt-8 border-t border-line pt-6">
      <h2 id="preview-accounts" className="text-base font-semibold">Test accounts</h2>
      <p className="mt-1 text-sm text-muted">
        {signedInAs ? `${signedInAs} cannot open the admin portal. Pick an account to switch.` : "One click signs you in. These exist only on this computer."}
      </p>
      <ul className="mt-3 divide-y divide-line">
        {Object.values(previewAccounts()).map((account) => (
          <li key={account.label} className="py-2 text-[0.9375rem]">
            <PreviewLink href={account.home} email={account.email} password={account.password}>Sign in as {account.label}</PreviewLink>
            <span className="meta block truncate">{account.email}, {account.password}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
