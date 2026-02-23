"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/weekly", label: "Weekly plan" },
  { href: "/cash-flow", label: "Cash flow" },
  { href: "/debt", label: "Debt" },
  { href: "/transactions", label: "Transactions" },
  { href: "/settings", label: "Settings" },
];

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <nav className="border-b border-border bg-muted/30">
      <div className="flex gap-1 overflow-x-auto max-w-4xl mx-auto px-2 py-2 scrollbar-hide">
        {navItems.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap",
              pathname.startsWith(href)
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
