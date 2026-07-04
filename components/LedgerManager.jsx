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

// type = "customer" | "supplier"
export default function LedgerManager({ type, title }) {
  const company = getActiveCompany();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const [serverError, setServerError] = useState("");

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { name: "", mobile: "", address: "", opening_balance: 0 },
  });

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("ledgers")
      .select("*")
      .eq("company_id", company.id)
      .eq("type", type)
      .order("name", { ascending: true });
    if (!error) setRows(data || []);
    setLoading(false);
  }

  function startCreate() {
    setEditingId(null);
    reset({ name: "", mobile: "", address: "", opening_balance: 0 });
    setShowForm(true);
  }

  function startEdit(row) {
    setEditingId(row.id);
    reset({
      name: row.name,
      mobile: row.mobile || "",
      address: row.address || "",
      opening_balance: row.opening_balance || 0,
    });
    setShowForm(true);
  }

  async function onSubmit(values) {
    setServerError("");
    const payload = {
      ...values,
      opening_balance: Number(values.opening_balance) || 0,
      company_id: company.id,
      type,
    };

    const query = editingId
      ? supabase.from("ledgers").update(payload).eq("id", editingId)
      : supabase.from("ledgers").insert(payload);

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
    if (!confirm("Delete this ledger? Existing vouchers referencing it may break.")) return;
    const { error } = await supabase.from("ledgers").delete().eq("id", id);
    if (!error) load();
  }

  const columns = useMemo(
    () => [
      { accessorKey: "name", header: "Name" },
      { accessorKey: "mobile", header: "Mobile" },
      { accessorKey: "address", header: "Address" },
      {
        accessorKey: "opening_balance",
        header: "Opening Balance",
        cell: ({ getValue }) => `₹${Number(getValue() || 0).toFixed(2)}`,
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button variant="outline" className="h-7 px-2 text-xs" onClick={() => startEdit(row.original)}>
              Edit
            </Button>
            <Button
              variant="destructive"
              className="h-7 px-2 text-xs"
              onClick={() => onDelete(row.original.id)}
            >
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
        <h1 className="text-xl font-semibold">{title}</h1>
        <Button onClick={startCreate}>+ New {title}</Button>
      </div>

      {showForm && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>{editingId ? `Edit ${title}` : `Create ${title}`}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Name</Label>
                <Input {...register("name", { required: "Name is required" })} />
                <ErrorText>{errors.name?.message}</ErrorText>
              </div>
              <div>
                <Label>Mobile Number</Label>
                <Input {...register("mobile")} />
              </div>
              <div className="sm:col-span-2">
                <Label>Address</Label>
                <Input {...register("address")} />
              </div>
              <div>
                <Label>Opening Balance</Label>
                <Input type="number" step="0.01" {...register("opening_balance")} />
              </div>
              <div className="sm:col-span-2">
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
              placeholder={`Search ${title.toLowerCase()}s...`}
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
                      No {title.toLowerCase()}s yet.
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
