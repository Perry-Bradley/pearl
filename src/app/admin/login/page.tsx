"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      router.push("/admin/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-5 py-16 bg-[#0e1014]">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#161920] border border-[#2c303a] p-8 text-[#fbf9f5] space-y-5"
      >
        <div>
          <p className="text-[10.5px] tracking-[0.2em] uppercase text-[#c9a96e] font-semibold">
            Restricted Console
          </p>
          <h1 className="font-serif text-3xl font-normal text-white mt-1">
            Pearl Reserves Admin
          </h1>
          <p className="text-xs text-[#aba498] mt-1">
            Sign in to manage catalog prices, SEO settings, connections, and Search Console analytics.
          </p>
        </div>

        {error && (
          <div className="bg-red-950/60 border border-red-700/60 text-red-200 px-3.5 py-2.5 text-xs">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="admin-pw" className="block text-xs tracking-[0.14em] uppercase text-[#cfc8ba] mb-2">
            Admin Password
          </label>
          <input
            id="admin-pw"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="w-full bg-[#0e1014] border border-[#353944] px-3.5 py-3 text-sm text-white outline-none focus:border-[#c9a96e]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#b5945b] text-white text-xs tracking-[0.18em] uppercase font-semibold py-3.5 hover:bg-[#9c7a44] transition-colors cursor-pointer disabled:opacity-60"
        >
          {loading ? "Signing In..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}
