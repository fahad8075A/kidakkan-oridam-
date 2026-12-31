"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, MessageSquare, Shield, User } from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";
import { getInitials } from "@/lib/format";
import { useApp } from "./Providers";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const NAV_LINKS = [
  { href: "/explore", label: "Explore Rooms" },
  { href: "/roommates", label: "Find Roommates" },
  { href: "/how-it-works", label: "How It Works" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, unreadNotifications, unreadMessages, logout } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#EEEEEE]/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-4 px-5 md:px-14">
        {/* Brand */}
        <Link
          href="/"
          className="text-[18px] font-extrabold tracking-tight text-[#C81E32] uppercase transition hover:opacity-85"
        >
          {BRAND_NAME}
        </Link>

        {/* Center nav — desktop */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(link.href + "/");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative text-[14px] font-medium transition ${
                  active
                    ? "text-[#C81E32]"
                    : "text-[#171717] hover:text-[#C81E32]"
                }`}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute -bottom-1 left-0 right-0 h-[2px] rounded-full bg-[#C81E32]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-3 md:gap-4">
          {!user ? (
            <Link
              href="/auth"
              className="hidden text-[14px] font-semibold text-[#171717] transition hover:text-[#C81E32] sm:inline-flex"
            >
              Login · Sign up
            </Link>
          ) : (
            <div className="relative hidden items-center gap-2 md:flex">
              <Link
                href="/messages"
                aria-label="Messages"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#171717] transition hover:bg-[#FFF0F1] hover:text-[#C81E32]"
              >
                <MessageSquare className="h-[18px] w-[18px]" />
                {unreadMessages > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C81E32] px-1 text-[10px] font-bold text-white">
                    {unreadMessages > 9 ? "9+" : unreadMessages}
                  </span>
                )}
              </Link>

              <Link
                href="/dashboard?tab=notifications"
                aria-label="Notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#171717] transition hover:bg-[#FFF0F1] hover:text-[#C81E32]"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadNotifications > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C81E32] px-1 text-[10px] font-bold text-white">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-[#EEEEEE] bg-white px-2 py-1.5 text-sm font-semibold text-[#171717] transition hover:border-[#FFD9DC] hover:bg-[#FFF0F1]"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-7 w-7 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFF0F1] text-xs font-bold text-[#C81E32]">
                    {getInitials(user.name)}
                  </span>
                )}
                <span className="max-w-[100px] truncate">{user.name.split(" ")[0]}</span>
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setMenuOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-12 z-50 w-52 overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_12px_36px_rgba(23,23,23,0.14)] ring-1 ring-black/5"
                    >
                      <Link
                        href="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#171717] hover:bg-[#FFF0F1] hover:text-[#C81E32]"
                      >
                        <User className="h-4 w-4" /> Dashboard
                      </Link>
                      {["MODERATOR", "ADMIN", "SUPER_ADMIN"].includes(user.role) && (
                        <Link
                          href="/control-center"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#171717] hover:bg-[#FFF0F1] hover:text-[#C81E32]"
                        >
                          <Shield className="h-4 w-4" /> Control Center
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          setMenuOpen(false);
                          await logout();
                          router.push("/");
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#C81E32] hover:bg-[#FFF0F1]"
                      >
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Mobile compact auth / bell */}
          {!user ? (
            <Link
              href="/auth"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-[#EEEEEE] px-3 text-xs font-semibold text-[#171717] sm:hidden"
            >
              Sign in
            </Link>
          ) : (
            <Link
              href="/dashboard?tab=notifications"
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl text-[#171717] hover:bg-[#FFF0F1] md:hidden"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadNotifications > 0 && (
                <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-[#C81E32]" />
              )}
            </Link>
          )}

          <Link href="/post" className="btn-primary hidden md:inline-flex">
            Post your room
          </Link>
        </div>
      </div>
    </header>
  );
}
