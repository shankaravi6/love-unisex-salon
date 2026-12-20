"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar, STAFF_PATHS } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { useData, useSession } from "@/lib/store";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { loaded, error } = useData();
  const { user, isAdmin } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  // staff may only open billing + bill history
  const forbidden = !!user && !isAdmin && !STAFF_PATHS.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (!loaded) return;
    if (!user) router.replace("/login");
    else if (forbidden) router.replace("/billing");
  }, [loaded, user, forbidden, router]);

  if (!loaded || !user || forbidden) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted">{error || "Loading…"}</div>;
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar menuOpen={menuOpen} onMenu={setMenuOpen} />
      <div className="min-w-0 flex-1">
        <TopBar />
        <main className="p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
