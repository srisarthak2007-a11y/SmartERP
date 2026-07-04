"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useForm, useFieldArray } from "react-hook-form";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
} from "@tanstack/react-table";
import { supabase } from "@/lib/supabaseClient";
import { getActiveCompany } from "@/lib/activeCompany";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Button from "@/components/ui/Button";
import ErrorText from "@/components/ui/ErrorText";

const CONFIG = {
  sales: {
    ledgerType: "customer",
    ledgerLabel: "Customer",
    vouchersTable: "sales_vouchers",
    itemsTable: "sales_voucher_items",
    ledgerFk: "customer_id",
    invoicePrefix: "INV",
    priceField: "selling_price",
    stockDirection: -1,
  },
  purchase: {
    ledgerType: "supplier",
    ledgerLabel: "Supplier",
    vouchersTable: "purchase_vouchers",
    itemsTable: "purchase_voucher_items",
    ledgerFk: "supplier_id",
    invoicePrefix: "PUR",
    priceField: "purchase_price",
    stockDirection: 1,
  },
};

export default function VoucherManager({ type }) {
  const cfg = CONFIG[type];
  const company = getActiveCompany();

  const [ledgers, setLedgers] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const { register, control, handleSubmit, reset, watch, setValue, formState: { errors } } =
    useForm({
      defaultValues: {
        ledger_id: "",
        voucher_date: new Date().toISOString().slice(0, 10),
        items: [{ stock_item_id: "", quantity: 1, rate: 0 }],
      },
    });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchedItems = watch("items");

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    const [{ data: ledgerData }, { data: stockData }, { data: voucherData }] = await Promise.all([
      supabase.from("ledgers").select("*").eq("company_id", company.id).eq("type", cfg.ledgerType).order("name"),
      supabase.from("stock_items").select("*").eq("company_id", company.id).order("name"),
      supabase.from(cfg.vouchersTable).select("*").eq("company_id", company.id).order("created_at", { ascending: false }),
    ]);
    setLedgers(ledgerData || []);
    setStockItems(stockData || []);
    setVouchers(voucherData || []);
    setLoading(false);
  }

  function stockItemById(id) {
    return stockItems.find((s) => s.id === id);
  }

  function ledgerNameById(id) {
    return ledgers.find((l) => l.id === id)?.name || "—";
  }

  function onStockItemChange(index, stockItemId) {
    const item = stockItemById(stockItemId);
    setValue(`items.${index}.rate`, item ? Number(item[cfg.priceField]) : 0);
  }

  function calculateTotals(items) {
    let baseTotal = 0;
    let gstTotal = 0;
    (items || []).forEach((line) => {
      const qty = Number(line.quantity) || 0;
      const rate = Number(line.rate) || 0;
      const amount = qty * rate;
      const item = stockItemById(line.stock_item_id);
      const gstPercent = item ? Number(item.gst_percent) || 0 : 0;
      baseTotal += amount;
      gstTotal += (amount * gstPercent) / 100;
    });
    return { baseTotal, gstTotal, grandTotal: baseTotal + gstTotal };
  }

  const totals = calculateTotals(watchedItems);

  function startCreate() {
    reset({
      ledger_id: "",
      voucher_date: new Date().toISOString().slice(0, 10),
      items: [{ stock_item_id: "", quantity: 1, rate: 0 }],
    });
    setShowForm(true);
  }

  async function nextInvoiceNo() {
    const { count } = await supabase
      .from(cfg.vouchersTable)
      .select("id", { count: "exact", head: true })
      .eq("company_id", company.id);
    return `${cfg.invoicePrefix}-${String((count || 0) + 1).padStart(4, "0")}`;
  }

  async function onSubmit(values) {
    setServerError("");

    if (!values.ledger_id) {
      setServerError(`Please select a ${cfg.ledgerLabel.toLowerCase()}`);
      return;
    }
    if (!values.items.length || values.items.some((i) => !i.stock_item_id)) {
      setServerError("Every line needs a stock item selected");
      return;
    }

    setSaving(true);
    try {
      const invoice_no = await nextInvoiceNo();

      let baseTotal = 0;
      let gstTotal = 0;
      values.items.forEach((line) => {
        const qty = Number(line.quantity) || 0;
        const rate = Number(line.rate) || 0;
        const amount = qty * rate;
        const item = stockItemById(line.stock_item_id);
        const gstPercent = item ? Number(item.gst_percent) || 0 : 0;
        baseTotal += amount;
        gstTotal += (amount * gstPercent) / 100;
      });
      const grandTotal = baseTotal + gstTotal;

      const { data: voucher, error: voucherErr } = await supabase
        .from(cfg.vouchersTable)
        .insert({
          company_id: company.id,
          [cfg.ledgerFk]: values.ledger_id,
          invoice_no,
          voucher_date: values.voucher_date,
          total_amount: grandTotal,
          gst_amount: gstTotal,
        })
        .select()
        .single();

      if (voucherErr) throw voucherErr;

      const lineRows = values.items.map((line) => ({
        voucher_id: voucher.id,
        stock_item_id: line.stock_item_id,
        quantity: Number(line.quantity),
        rate: Number(line.rate),
        amount: Number(line.quantity) * Number(line.rate),
      }));
      const { error: itemsErr } = await supabase.from(cfg.itemsTable).insert(lineRows);
      if (itemsErr) throw itemsErr;

      for (const line of values.items) {
        const item = stockItemById(line.stock_item_id);
        if (!item) continue;
        const newQty = Number(item.quantity) + cfg.stockDirection * Number(line.quantity);
        const { error: stockErr } = await supabase
          .from("stock_items")
          .update({ quantity: newQty })
          .eq("id", item.id);
        if (stockErr) throw stockErr;
      }

      setShowForm(false);
      loadAll();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const columns = useMemo(
    () => [
      { accessorKey: "invoice_no", header: "Invoice No" },
      { accessorKey: "voucher_date", header: "Date" },
      {
        id: "ledger",
        header: cfg.ledgerLabel,
        cell: ({ row }) => ledgerNameById(row.original[cfg.ledgerFk]),
      },
      {
        accessorKey: "total_amount",
        header: "Total",
        cell: ({ getValue }) => `₹${Number(getValue() || 0).toFixed(2)}`,
      },
      {
        accessorKey: "gst_amount",
        header: "GST",
        cell: ({ getValue }) => `₹${Number(getValue() || 0).toFixed(2)}`,
      },
      {
        id: "view",
        header: "",
        cell: ({ row }) => (
          <Link
            href={`/dashboard/invoice/${type}/${row.original.id}`}
            className="text-xs text-primary underline"
          >
            View / Print
          </Link>
        ),
      },
    ],
    [ledgers]
  );

  const table = useReactTable({
    data: vouchers,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">{cfg.invoicePrefix === "INV" ? "Sales Voucher" : "Purchase Voucher"}</h1>
        <Button onClick={startCreate}>+ New {cfg.invoicePrefix === "INV" ? "Sale" : "Purchase"}</Button>
      </div>

      {showForm && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>New {cfg.ledgerLabel} {cfg.invoicePrefix === "INV" ? "Bill" : "Entry"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>{cfg.ledgerLabel}</Label>
                  <select
                    {...register("ledger_id", { required: true })}
                    className="flex h-9 w-full rounded-md border border-border bg-card px-2 text-sm"
                  >
                    <option value="">Select {cfg.ledgerLabel.toLowerCase()}...</option>
                    {ledgers.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                  {ledgers.length === 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      No {cfg.ledgerLabel.toLowerCase()}s yet — create one first in Masters.
                    </p>
                  )}
                </div>
                <div>
                  <Label>Date</Label>
                  <Input type="date" {...register("voucher_date")} />
                </div>
              </div>

              <div>
                <Label>Items</Label>
                <div className="space-y-2">
                  {fields.map((field, index) => (
                    <div key={field.id} className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-5">
                        <select
                          {...register(`items.${index}.stock_item_id`, { required: true })}
                          onChange={(e) => {
                            register(`items.${index}.stock_item_id`).onChange(e);
                            onStockItemChange(index, e.target.value);
                          }}
                          className="flex h-9 w-full rounded-md border border-border bg-card px-2 text-sm"
                        >
                          <option value="">Select item...</option>
                          {stockItems.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} (stock: {s.quantity} {s.unit})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-2">
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          placeholder="Qty"
                          {...register(`items.${index}.quantity`, { required: true, min: 0.01 })}
                        />
                      </div>
                      <div className="col-span-2">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Rate"
                          {...register(`items.${index}.rate`, { required: true })}
                        />
                      </div>
                      <div className="col-span-2 text-sm text-muted-foreground">
                        ₹{((Number(watchedItems?.[index]?.quantity) || 0) * (Number(watchedItems?.[index]?.rate) || 0)).toFixed(2)}
                      </div>
                      <div className="col-span-1">
                        <Button
                          type="button"
                          variant="destructive"
                          className="h-9 w-full px-0 text-xs"
                          onClick={() => remove(index)}
                          disabled={fields.length === 1}
                        >
                          ✕
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2"
                  onClick={() => append({ stock_item_id: "", quantity: 1, rate: 0 })}
                >
                  + Add line
                </Button>
              </div>

              <div className="flex justify-end">
                <div className="w-64 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>₹{totals.baseTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">GST</span>
                    <span>₹{totals.gstTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-semibold border-t border-border pt-1">
                    <span>Total</span>
                    <span>₹{totals.grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <ErrorText>{serverError}</ErrorText>
              <div className="flex gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Voucher"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <p className="p-4 text-sm text-muted-foreground">Loading...</p>
          ) : (
            <table className="erp-table w-full">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => (
                      <th key={h.id}>{flexRender(h.column.columnDef.header, h.getContext())}</th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                    ))}
                  </tr>
                ))}
                {table.getRowModel().rows.length === 0 && (
                  <tr>
                    <td colSpan={columns.length} className="py-6 text-center text-sm text-muted-foreground">
                      No vouchers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}