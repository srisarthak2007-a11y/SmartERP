"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { getActiveCompany } from "@/lib/activeCompany";
import Button from "@/components/ui/Button";

const CONFIG = {
  sales: {
    vouchersTable: "sales_vouchers",
    itemsTable: "sales_voucher_items",
    ledgerFk: "customer_id",
    ledgerLabel: "Bill To (Customer)",
    heading: "Sales Invoice",
  },
  purchase: {
    vouchersTable: "purchase_vouchers",
    itemsTable: "purchase_voucher_items",
    ledgerFk: "supplier_id",
    ledgerLabel: "Purchased From (Supplier)",
    heading: "Purchase Invoice",
  },
};

export default function InvoicePage() {
  const params = useParams();
  const router = useRouter();
  const { type, id } = params;
  const cfg = CONFIG[type];
  const company = getActiveCompany();

  const [voucher, setVoucher] = useState(null);
  const [items, setItems] = useState([]);
  const [ledger, setLedger] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
const invoiceRef = useRef(null);

  useEffect(() => {
    if (cfg) load();
  }, [id, type]);

  async function load() {
    setLoading(true);
    setError("");

    const { data: voucherData, error: vErr } = await supabase
      .from(cfg.vouchersTable)
      .select("*")
      .eq("id", id)
      .single();

    if (vErr || !voucherData) {
      setError("Voucher not found.");
      setLoading(false);
      return;
    }
    setVoucher(voucherData);

    const [{ data: itemRows }, { data: ledgerData }] = await Promise.all([
      supabase
        .from(cfg.itemsTable)
        .select("*, stock_items(name, unit, gst_percent)")
        .eq("voucher_id", id),
      supabase
        .from("ledgers")
        .select("*")
        .eq("id", voucherData[cfg.ledgerFk])
        .single(),
    ]);

    setItems(itemRows || []);
    setLedger(ledgerData || null);
    setLoading(false);
  }

  if (!cfg) {
    return <p className="p-6 text-sm text-destructive">Invalid invoice type.</p>;
  }
  if (loading) {
    return <p className="p-6 text-sm text-muted-foreground">Loading invoice...</p>;
  }
  if (error) {
    return <p className="p-6 text-sm text-destructive">{error}</p>;
  }
  async function downloadPdf() {
  if (!invoiceRef.current) return;
  setDownloading(true);
  try {
    const html2pdf = (await import("html2pdf.js")).default;
    await html2pdf()
      .set({
        margin: 10,
        filename: `${voucher.invoice_no}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      })
      .from(invoiceRef.current)
      .save();
  } catch (err) {
    alert("PDF download failed. Please use the Print button instead.");
  } finally {
    setDownloading(false);
  }
}

  const subtotal = (voucher.total_amount || 0) - (voucher.gst_amount || 0);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex gap-2">
        <Button variant="outline" onClick={() => router.back()}>← Back</Button>
        <Button onClick={downloadPdf} disabled={downloading}>
  {downloading ? "Preparing PDF..." : "Download PDF"}
</Button>
<Button variant="outline" onClick={() => window.print()}>Print</Button>
      </div>

      <div ref={invoiceRef} className="rounded-lg border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 flex items-start justify-between border-b border-border pb-4">
          <div>
            <h1 className="text-xl font-bold">{company?.name || "Your Company"}</h1>
            <p className="text-sm text-muted-foreground">{company?.address}</p>
            <p className="text-sm text-muted-foreground">
              {company?.state} {company?.gst_number ? `· GSTIN: ${company.gst_number}` : ""}
            </p>
          </div>
          <div className="text-right">
            <h2 className="text-lg font-semibold">{cfg.heading}</h2>
            <p className="text-sm text-muted-foreground">Invoice No: {voucher.invoice_no}</p>
            <p className="text-sm text-muted-foreground">Date: {voucher.voucher_date}</p>
          </div>
        </div>

        <div className="mb-6">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{cfg.ledgerLabel}</p>
          <p className="font-medium">{ledger?.name}</p>
          <p className="text-sm text-muted-foreground">{ledger?.address}</p>
          <p className="text-sm text-muted-foreground">{ledger?.mobile}</p>
        </div>

        <table className="erp-table mb-6 w-full">
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>GST %</th>
              <th className="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((line) => (
              <tr key={line.id}>
                <td>{line.stock_items?.name || "—"}</td>
                <td>{line.quantity} {line.stock_items?.unit}</td>
                <td>₹{Number(line.rate).toFixed(2)}</td>
                <td>{line.stock_items?.gst_percent || 0}%</td>
                <td className="text-right">₹{Number(line.amount).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-64 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">GST</span>
              <span>₹{Number(voucher.gst_amount || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-1 text-base font-semibold">
              <span>Total</span>
              <span>₹{Number(voucher.total_amount || 0).toFixed(2)}</span>
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          Generated by SmartERP — Thank you for your business.
        </p>
      </div>
    </div>
  );
}
