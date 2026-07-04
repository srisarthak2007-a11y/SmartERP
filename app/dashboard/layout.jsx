"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { getActiveCompany, clearActiveCompany } from "@/lib/activeCompany";
import Sidebar from "@/components/Sidebar";
import CommandPalette from "@/components/CommandPalette";

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [company, setCompany] = useState(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    async function guard() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace("/login");
        return;
      }
      const activeCompany = getActiveCompany();
      if (!activeCompany) {
        router.replace("/companies");
        return;
      }
      setCompany(activeCompany);
      setReady(true);
    }
    guard();
  }, [router]);

  const handleKeyDown = useCallback(
    async (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "q") {
        e.preventDefault();
        await supabase.auth.signOut();
        clearActiveCompany();
        router.replace("/login");
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "h") {
        e.preventDefault();
        router.push("/dashboard");
        return;
      }
      if (e.key === "F8") {
        e.preventDefault();
        router.push("/dashboard/vouchers/sales");
        return;
      }
      if (e.key === "F9") {
        e.preventDefault();
        router.push("/dashboard/vouchers/purchase");
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        router.push("/dashboard/ledgers/customers");
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        router.push("/dashboard/ledgers/suppliers");
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "i") {
        e.preventDefault();
        router.push("/dashboard/stock-items");
        return;
      }
      if (e.key === "Escape") {
        const tag = document.activeElement?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          router.push("/dashboard");
        }
      }
    },
    [router]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  return (
    <div className="flex">
      <Sidebar company={company} />
      <main className="flex-1 overflow-y-auto bg-background p-6">{children}</main>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}