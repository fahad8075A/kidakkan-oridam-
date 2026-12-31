"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, MessageSquare, Plus, User } from "lucide-react";
import { useApp } from "./Providers";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { unreadMessages } = useApp();

  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/explore", label: "Explore", icon: Compass },
    { href: "/post", label: "＋ Post", icon: Plus, isPost: true },
    {
      href: "/messages",
      label: "Messages",
      icon: MessageSquare,
      badge: unreadMessages,
    },
    { href: "/dashboard", label: "Profile", icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#EEEEEE] bg-white/98 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                active ? "text-[#C81E32]" : "text-[#6B6B6B]"
              }`}
            >
              <div className="relative">
                <Icon
                  className={`h-[19px] w-[19px] ${
                    item.isPost && active ? "stroke-[2.5]" : ""
                  }`}
                />
                {Boolean(item.badge && item.badge > 0) && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C81E32] px-1 text-[9px] font-bold text-white">
                    {item.badge! > 9 ? "9+" : item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
