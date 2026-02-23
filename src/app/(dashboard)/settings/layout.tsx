import Link from "next/link";

const settingsNav = [
  { href: "/settings/accounts", label: "Accounts" },
  { href: "/settings/income", label: "Income" },
  { href: "/settings/bills", label: "Bills" },
  { href: "/settings/categories", label: "Categories" },
];

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="flex gap-2 flex-wrap">
        {settingsNav.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="px-3 py-1.5 rounded-md text-sm bg-muted hover:bg-muted/80"
          >
            {label}
          </Link>
        ))}
      </div>
      {children}
    </div>
  );
}
