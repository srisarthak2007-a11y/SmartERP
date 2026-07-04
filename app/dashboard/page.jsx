"use client";

import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";

const TILES = [
  { href: "/dashboard/ledgers/customers", title: "Customer Ledger", desc: "Manage customers who buy from you" },
  { href: "/dashboard/ledgers/suppliers", title: "Supplier Ledger", desc: "Manage suppliers you purchase from" },
  { href: "/dashboard/stock-items", title: "Stock Items", desc: "Items you sell, with quantity and pricing" },
  { href: "/dashboard/vouchers/sales", title: "Sales Voucher", desc: "Bill a customer, stock reduces automatically" },
  { href: "/dashboard/vouchers/purchase", title: "Purchase Voucher", desc: "Record a purchase, stock increases automatically" },
];

export default function DashboardHome() {
  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold">Gateway of SmartERP</h1>
      <p className="mb-6 text-sm text-muted-foreground">Pick a module to get started.</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TILES.map((tile) => (
          <Link key={tile.href} href={tile.href}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
                <CardTitle>{tile.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{tile.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
