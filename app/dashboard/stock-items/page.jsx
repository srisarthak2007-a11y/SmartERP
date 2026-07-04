"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  flexRender,
} from "@tanstack/react-table";
import { supabase } from "@/lib/supabaseClient";
import { getActiveCompany } from "@/lib/activeCompany";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Button from "@/components/ui/Button";
import ErrorText from "@/components/ui/ErrorText";

const UNITS = ["PCS", "KG", "BOX", "LTR"];

export default function StockItemsPage() {
  const company = getActiveCompany();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const [serverError, setServerError] = useState("");

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: {
      name: "",
      sku: "",
      unit: "PCS",
      purchase_price: 0,
      selling_price: 0,
      quantity: 0,
      gst_percent: 0,
    },
  });

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("stock_items")
      .select("*")
      .eq("company_id", company.id)
      .order("name", { ascending: true });
    if (!error) setRows(data || []);
    setLoading(false);
  }

  function startCreate() {
    setEditingId(null);
    reset({ name: "", sku: "", unit: "PCS", purchase_price: 0, selling_price: 0, quantity: 0, gst_percent: 0 });
    setShowForm(true);
  }

  function startEdit(row) {
    setEditingId(row.id);
    reset(row);
    setShowForm(true);
  }

  async function onSubmit(values) {
    setServerError("");
    const payload = {
      ...values,
      company_id: company.id,
      purchase_price: Number(values.purchase_price) || 0,
      selling_price: Number(values.selling_price) || 0,
      quantity: Number(values.quantity) || 0,
      gst_percent: Number(values.gst_percent) || 0,
    };

    const query = editingId
      ? supabase.from("stock_items").update(payload).eq("id", editingId)
      : supabase.from("stock_items").insert(payload);

    const { error } = await query;
    if (error) {
      setServerError(error.message);
      return;
    }
    setShowForm(false);
    setEditingId(null);
    load();
  }

  async function onDelete(id) {
    if (!confirm("Delete this stock item?")) return;
    const { error } = await supabase.from("stock_items").delete().eq("id", id);
    if (!error) load();
  }

  const columns = useMemo(
    () => [
      { accessorKey: "name", header: "Item Name" },
      { accessorKey: "sku", header: "SKU" },
      { accessorKey: "unit", header: "Unit" },
      {
        accessorKey: "purchase_price",
        header: "Purchase Price",
        cell: ({ getValue }) => `₹${Number(getValue() || 0).toFixed(2)}`,
      },
      {
        accessorKey: "selling_price",
        header: "Selling Price",
        cell: ({ getValue }) => `₹${Number(getValue() || 0).toFixed(2)}`,
      },
      {
        accessorKey: "quantity",
        header: "Quantity",
        cell: ({ getValue, row }) => (
          <span className={Number(getValue()) <= 5 ? "font-semibold text-destructive" : ""}>
            {getValue()} {row.original.unit}
          </span>
        ),
      },
      { accessorKey: "gst_percent", header: "GST %" },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button variant="outline" className="h-7 px-2 text-xs" onClick={() => startEdit(row.original)}>
              Edit
            </Button>
            <Button variant="destructive" className="h-7 px-2 text-xs" onClick={() => onDelete(row.original.id)}>
              Delete
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Stock Items</h1>
        <Button onClick={startCreate}>+ New Item</Button>
      </div>

      {showForm && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>{editingId ? "Edit Item" : "Create Item"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label>Item Name</Label>
                <Input {...register("name", { required: "Item name is required" })} />
                <ErrorText>{errors.name?.message}</ErrorText>
              </div>
              <div>
                <Label>SKU</Label>
                <Input {...register("sku")} />
              </div>
              <div>
                <Label>Unit</Label>
                <select
                  {...register("unit")}
                  className="flex h-9 w-full rounded-md border border-border bg-card px-2 text-sm"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Purchase Price</Label>
                <Input type="number" step="0.01" {...register("purchase_price")} />
              </div>
              <div>
                <Label>Selling Price</Label>
                <Input type="number" step="0.01" {...register("selling_price")} />
              </div>
              <div>
                <Label>Quantity</Label>
                <Input type="number" step="1" {...register("quantity")} />
              </div>
              <div>
                <Label>GST %</Label>
                <Input type="number" step="0.01" {...register("gst_percent")} />
              </div>
              <div className="sm:col-span-3">
                <ErrorText>{serverError}</ErrorText>
                <div className="flex gap-2">
                  <Button type="submit">Save</Button>
                  <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <div className="border-b border-border p-3">
            <Input
              placeholder="Search items..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="max-w-xs"
            />
          </div>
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
                      No stock items yet.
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
