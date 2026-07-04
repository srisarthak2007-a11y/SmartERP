"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { clearActiveCompany } from "@/lib/activeCompany";
import { cn } from "@/lib/utils";

const NAV_SECTIONS = [
  {
    label: "Masters",
    items: [
      { href: "/dashboard/ledgers/customers", label: "Customer Ledger" },
      { href: "/dashboard/ledgers/suppliers", label: "Supplier Ledger" },
      { href: "/dashboard/stock-items", label: "Stock Items" },
    ],
  },
  {
    label: "Vouchers",
    items: [
      { href: "/dashboard/vouchers/sales", label: "Sales Voucher" },
      { href: "/dashboard/vouchers/purchase", label: "Purchase Voucher" },
    ],
  },
];

export default function Sidebar({ company }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await supabase.auth.signOut();
    clearActiveCompany();
    router.replace("/login");
  }

  function switchCompany() {
    clearActiveCompany();
    router.push("/companies");
  }

  return (
    <aside className="no-print flex h-screen w-60 flex-col border-r border-border bg-card">
      <div className="border-b border-border px-4 py-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Gateway of</p>
        <p className="text-lg font-semibold leading-tight">SmartERP</p>
        <button
          onClick={switchCompany}
          className="mt-2 block truncate text-left text-xs text-primary underline"
          title="Switch company"
        >
          {company?.name || "Select company"}
        </button>
        <p className="mt-2 text-xs text-muted-foreground">
          Press <kbd className="rounded border border-border bg-muted px-1">Ctrl</kbd>+
          <kbd className="rounded border border-border bg-muted px-1">K</kbd> to jump anywhere
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        <Link
          href="/dashboard"
          className={cn(
            "mb-3 block rounded-md px-3 py-2 text-sm font-medium",
            pathname === "/dashboard" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
          )}
        >
          Dashboard
        </Link>

        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="mb-4">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {section.label}
            </p>
            {section.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "block rounded-md px-3 py-2 text-sm",
                  pathname === item.href
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted"
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <button onClick={handleLogout} className="text-xs text-muted-foreground hover:text-destructive">
          Log out
        </button>
      </div>
    </aside>
  );
}