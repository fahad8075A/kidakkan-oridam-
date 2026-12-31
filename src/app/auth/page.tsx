"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { BRAND_NAME, KERALA_CITIES } from "@/lib/brand";
import { useApp } from "@/components/Providers";

function AuthForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const { refreshUser, toast } = useApp();

  const nextUrl = sp.get("next") || "/dashboard";
  const safeNext = nextUrl.startsWith("/") ? nextUrl : "/dashboard";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Kochi");
  const [occupation, setOccupation] = useState("");
  const [accountType, setAccountType] = useState<"USER" | "HOST">("USER");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, phone, city, occupation, accountType };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      await refreshUser();
      toast(
        mode === "login" ? `Welcome back, ${data.user.name}!` : "Account created!",
        "success"
      );
      router.push(safeNext);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hero-gradient flex min-h-[calc(100vh-140px)] items-center justify-center px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="card-surface w-full max-w-[440px] space-y-5 p-6 md:p-8"
      >
        <div className="space-y-1 text-center">
          <div className="text-sm font-extrabold uppercase tracking-wider text-[#C81E32]">
            {BRAND_NAME}
          </div>
          <h1 className="text-[24px] font-bold text-[#171717]">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="text-xs text-[#6B6B6B]">
            Secure session authentication · No spam, no broker fees
          </p>
        </div>

        {/* Toggle pills */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#FFF0F1] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-sm font-semibold transition ${
              mode === "login"
                ? "bg-[#C81E32] text-white shadow-sm"
                : "text-[#C81E32]"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-sm font-semibold transition ${
              mode === "register"
                ? "bg-[#C81E32] text-white shadow-sm"
                : "text-[#C81E32]"
            }`}
          >
            Sign up
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-[#FFD9DC] bg-[#FFF0F1] px-3.5 py-2.5 text-xs font-semibold text-[#C81E32]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <label className="block space-y-1 text-[13px] font-semibold">
              <span>Full name</span>
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Akhil Raj"
                className="input-field"
              />
            </label>
          )}

          <label className="block space-y-1 text-[13px] font-semibold">
            <span>Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </label>

          <label className="block space-y-1 text-[13px] font-semibold">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                mode === "register" ? "At least 8 characters" : "Enter password"
              }
              className="input-field"
            />
          </label>

          {mode === "register" && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-[13px] font-semibold">
                <span>City</span>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field"
                >
                  {KERALA_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-[13px] font-semibold">
                <span>Phone</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="input-field"
                />
              </label>

              <label className="col-span-2 block space-y-1 text-[13px] font-semibold">
                <span>Occupation</span>
                <input
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="e.g. Student, Software Engineer"
                  className="input-field"
                />
              </label>

              <div className="col-span-2 space-y-1.5">
                <span className="text-[13px] font-semibold">I want to</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountType("USER")}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold transition ${
                      accountType === "USER"
                        ? "border-[#C81E32] bg-[#FFF0F1] text-[#C81E32]"
                        : "border-[#EEEEEE] text-[#737373]"
                    }`}
                  >
                    Find a room
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountType("HOST")}
                    className={`min-h-[40px] rounded-xl border text-xs font-semibold transition ${
                      accountType === "HOST"
                        ? "border-[#C81E32] bg-[#FFF0F1] text-[#C81E32]"
                        : "border-[#EEEEEE] text-[#737373]"
                    }`}
                  >
                    List a spare room
                  </button>
                </div>
              </div>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading
              ? mode === "login"
                ? "Signing in..."
                : "Creating account..."
              : mode === "login"
              ? "Sign in"
              : "Create account"}
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#6B6B6B]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#C81E32]" />
          <span>Protected with bcrypt password hashing &amp; HttpOnly sessions</span>
        </div>
      </motion.div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#6B6B6B]">Loading...</div>}>
      <AuthForm />
    </Suspense>
  );
}
