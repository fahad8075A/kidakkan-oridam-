"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import type { SafeUserDTO } from "@/types";

interface ToastItem {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

interface AppContextValue {
  user: SafeUserDTO | null;
  authLoading: boolean;
  unreadNotifications: number;
  unreadMessages: number;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  toast: (message: string, type?: ToastItem["type"]) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside Providers");
  return ctx;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SafeUserDTO | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback(
    (message: string, type: ToastItem["type"] = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = await res.json();
      setUser(data.user || null);
      setUnreadNotifications(data.unreadNotifications || 0);
      setUnreadMessages(data.unreadMessages || 0);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUnreadNotifications(0);
    setUnreadMessages(0);
    toast("Signed out successfully", "info");
  }, [toast]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Register lightweight service worker for PWA support
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider
        value={{
          user,
          authLoading,
          unreadNotifications,
          unreadMessages,
          refreshUser,
          logout,
          toast,
        }}
      >
        {children}

        {/* Toast stack */}
        <div
          className="fixed bottom-24 right-4 z-[90] flex flex-col gap-2 md:bottom-6 md:right-6"
          aria-live="polite"
        >
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                className="flex min-w-[260px] max-w-[360px] items-center gap-2.5 rounded-2xl bg-white px-4 py-3 text-sm font-medium text-[#171717] shadow-[0_12px_32px_rgba(23,23,23,0.14)] ring-1 ring-black/5"
              >
                {t.type === "success" && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
                {t.type === "error" && (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#C81E32]" />
                )}
                {t.type === "info" && (
                  <Info className="h-4 w-4 shrink-0 text-[#C81E32]" />
                )}
                <span className="flex-1">{t.message}</span>
                <button
                  type="button"
                  onClick={() =>
                    setToasts((prev) => prev.filter((item) => item.id !== t.id))
                  }
                  aria-label="Dismiss notification"
                  className="rounded-lg p-1 text-[#6B6B6B] hover:bg-[#FFF0F1] hover:text-[#C81E32]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </AppContext.Provider>
    </MotionConfig>
  );
}
