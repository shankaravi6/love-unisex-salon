import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb, out } from "@/lib/server/db";
import { BillView } from "./BillView";

/** Public: the long random token in the link is the key to this one bill. */
export const metadata: Metadata = {
  title: "Your bill - Love Unisex Salon",
  robots: { index: false, follow: false },
};

export default function PublicBillPage({ params }: PageProps<"/bill/[token]">) {
  return (
    <main className="min-h-screen bg-[#efe7db] px-3 py-5 text-[#2a201a]">
      <Suspense fallback={<p className="text-center text-sm">Loading your bill…</p>}>
        {params.then(({ token }) => (
          <SharedBill token={token} />
        ))}
      </Suspense>
    </main>
  );
}

async function SharedBill({ token }: { token: string }) {
  if (!/^[A-Za-z0-9_-]{22}$/.test(token)) notFound();
  await connection(); // read the database only for a real request, never while prerendering
  const db = await getDb();
  const bill = await db.bills.findOne({ shareToken: token });
  if (!bill) notFound();
  const [branch, settings] = await Promise.all([
    db.branches.findOne({ _id: bill.branchId }),
    db.settings.findOne({ _id: "app" }),
  ]);
  if (!settings) notFound();

  const data = out(bill);
  return (
    <BillView
      // internal user ids stay on the server
      bill={{ ...data, attendedBy: data.attendedBy && { ...data.attendedBy, id: "" } }}
      branch={branch ? out(branch) : undefined}
      template={{ ...settings.template, paperSize: "A4" }}
    />
  );
}
