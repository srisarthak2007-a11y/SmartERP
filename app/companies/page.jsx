"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { supabase } from "@/lib/supabaseClient";
import { setActiveCompany } from "@/lib/activeCompany";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Label from "@/components/ui/Label";
import Button from "@/components/ui/Button";
import ErrorText from "@/components/ui/ErrorText";

const MAX_COMPANIES = 5;

export default function CompaniesPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [serverError, setServerError] = useState("");

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  useEffect(() => {
    loadCompanies();
  }, []);

  async function loadCompanies() {
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) {
      router.replace("/login");
      return;
    }
    const { data, error } = await supabase
      .from("companies")
      .select("*")
      .order("created_at", { ascending: true });
    if (!error) setCompanies(data || []);
    setLoading(false);
  }

  async function onCreate(values) {
    setServerError("");
    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("companies")
      .insert({
        user_id: userData.user.id,
        name: values.name,
        address: values.address,
        gst_number: values.gst_number,
        state: values.state,
      })
      .select()
      .single();

    if (error) {
      setServerError(error.message);
      return;
    }
    setCompanies((prev) => [...prev, data]);
    setShowForm(false);
    reset();
  }

  function selectCompany(company) {
    setActiveCompany(company);
    router.push("/dashboard");
  }

  async function deleteCompany(id) {
    if (!confirm("Delete this company and ALL its data? This cannot be undone.")) return;
    const { error } = await supabase.from("companies").delete().eq("id", id);
    if (!error) setCompanies((prev) => prev.filter((c) => c.id !== id));
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">Loading companies...</div>;
  }

  return (
    <div className="min-h-screen bg-muted px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-semibold">Select a Company</h1>
          <Button variant="ghost" onClick={logout}>Log out</Button>
        </div>

        <div className="grid gap-3">
          {companies.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.state || "No state set"} {c.gst_number ? `· GST: ${c.gst_number}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => selectCompany(c)}>Open</Button>
                  <Button variant="destructive" onClick={() => deleteCompany(c.id)}>Delete</Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {companies.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No companies yet. Create your first one below to get started.
            </p>
          )}
        </div>

        <div className="mt-6">
          {!showForm ? (
            <Button
              onClick={() => setShowForm(true)}
              disabled={companies.length >= MAX_COMPANIES}
            >
              + Create Company {companies.length >= MAX_COMPANIES && "(limit reached)"}
            </Button>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>New Company</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit(onCreate)} className="space-y-3">
                  <div>
                    <Label htmlFor="name">Company Name</Label>
                    <Input id="name" {...register("name", { required: "Company name is required" })} />
                    <ErrorText>{errors.name?.message}</ErrorText>
                  </div>
                  <div>
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" {...register("address")} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="state">State</Label>
                      <Input id="state" {...register("state")} />
                    </div>
                    <div>
                      <Label htmlFor="gst_number">GST Number</Label>
                      <Input id="gst_number" {...register("gst_number")} />
                    </div>
                  </div>
                  <ErrorText>{serverError}</ErrorText>
                  <div className="flex gap-2">
                    <Button type="submit">Save Company</Button>
                    <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
