"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { actions, useData, useSession } from "@/lib/store";
import { Button, Input } from "@/components/ui";
import { Crown } from "@/components/Crown";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPage() {
  const router = useRouter();
  const { loaded, error: loadError } = useData();
  const [busy, setBusy] = useState(false);
  const { user } = useSession();
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (loaded && user) router.replace("/billing");
  }, [loaded, user, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const err = await actions.login(userId, password);
    setBusy(false);
    if (err) setError(err);
    else router.replace("/billing");
  }

  return (
    <main className="bg-hex relative flex min-h-screen items-center justify-center p-4 sm:p-8">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      {/* Compact card: form on the left, framed photo on the right */}
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-gold/25 bg-surface shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] md:grid-cols-2">
        <form onSubmit={submit} className="flex flex-col justify-center space-y-5 p-8 sm:p-12 md:order-2">
          <div className="text-center">
            <Crown className="mx-auto h-12 w-12" />
            <h1 className="text-gold-gradient mt-3 text-3xl font-semibold uppercase">Login</h1>
            <p className="mt-1 font-serif text-lg italic text-muted">to your salon account</p>
          </div>
          <Input
            label="User ID"
            value={userId}
            onChange={(e) => {
              setUserId(e.target.value);
              setError("");
            }}
            autoComplete="username"
            autoFocus
            required
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError("");
            }}
            autoComplete="current-password"
            required
            error={error || loadError}
          />
          <Button type="submit" className="w-full rounded-full" disabled={busy}>
            {busy ? "Signing in…" : "Login"}
          </Button>
        </form>

        <div className="relative hidden p-3 md:order-1 md:block">
          <div
            className="relative h-full min-h-[28rem] overflow-hidden rounded-2xl bg-cover bg-center"
            style={{ backgroundImage: "url(/salon-login.jpg)" }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />
            <div className="absolute inset-x-0 bottom-8 px-6 text-center">
              <p className="font-display text-3xl font-semibold uppercase tracking-widest text-gold-gradient-static">
                Love Unisex Salon
              </p>
              <p className="mt-1 font-serif text-lg italic text-[#efe7dc]">Style. Care. Confidence.</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
