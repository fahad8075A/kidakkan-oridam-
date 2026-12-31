"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  Check,
  Edit3,
  Heart,
  Home,
  LogOut,
  Plus,
  Shield,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { FOOD_OPTIONS, GENDER_OPTIONS, KERALA_CITIES } from "@/lib/brand";
import { formatINR, formatRelativeTime, formatShortDate } from "@/lib/format";
import type { PropertyDTO } from "@/types";
import { useApp } from "@/components/Providers";
import { RoomCard } from "@/components/RoomCard";
import { EmptyState, LoadingSpinner } from "@/components/States";
import { PageFade } from "@/components/MotionPrimitives";

type Tab = "listings" | "requests" | "favourites" | "notifications" | "profile";

interface RequestRow {
  id: string;
  message: string;
  moveInDate: string | null;
  status: string;
  createdAt: string;
  property: {
    id: string;
    title: string;
    city: string;
    locality: string;
    monthlyRent: number;
    host?: { id: string; name: string };
  };
  applicant?: {
    id: string;
    name: string;
    email: string;
    occupation: string | null;
    city: string | null;
    isVerified: boolean;
  };
}

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

function DashboardContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, authLoading, refreshUser, logout, toast } = useApp();

  const initialTab = (sp.get("tab") as Tab) || "listings";
  const [tab, setTab] = useState<Tab>(initialTab);

  const [myListings, setMyListings] = useState<PropertyDTO[]>([]);
  const [favourites, setFavourites] = useState<PropertyDTO[]>([]);
  const [sentReqs, setSentReqs] = useState<RequestRow[]>([]);
  const [receivedReqs, setReceivedReqs] = useState<RequestRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Profile form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Kochi");
  const [occupation, setOccupation] = useState("");
  const [bio, setBio] = useState("");
  const [gender, setGender] = useState("");
  const [foodPreference, setFoodPreference] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setCity(user.city || "Kochi");
      setOccupation(user.occupation || "");
      setBio(user.bio || "");
      setGender(user.gender || "");
      setFoodPreference(user.foodPreference || "");
    }
  }, [user]);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [pRes, fRes, rRes, nRes] = await Promise.all([
        fetch("/api/properties?mine=true&limit=48", { cache: "no-store" }),
        fetch("/api/favourites", { cache: "no-store" }),
        fetch("/api/requests", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);
      if (pRes.ok) setMyListings((await pRes.json()).items || []);
      if (fRes.ok) setFavourites((await fRes.json()).items || []);
      if (rRes.ok) {
        const rd = await rRes.json();
        setSentReqs(rd.sent || []);
        setReceivedReqs(rd.received || []);
      }
      if (nRes.ok) setNotifications((await nRes.json()).items || []);
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && user) loadAll();
    else if (!authLoading) setLoadingData(false);
  }, [authLoading, user, loadAll]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-md px-5 py-16">
        <EmptyState
          title="Sign in to open your dashboard"
          description="Manage your listings, join requests, saved rooms, notifications and profile."
          action={
            <Link href="/auth?next=/dashboard" className="btn-primary">
              Login · Sign up
            </Link>
          }
        />
      </div>
    );
  }

  const updateListingStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/properties/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setMyListings((prev) =>
        prev.map((l) => (l.id === id ? { ...l, status } : l))
      );
      toast(`Listing marked as ${status.toLowerCase()}`, "success");
    } else {
      toast("Could not update listing status", "error");
    }
  };

  const deleteListing = async (id: string) => {
    if (!window.confirm("Delete this room listing permanently?")) return;
    const res = await fetch(`/api/properties/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMyListings((prev) => prev.filter((l) => l.id !== id));
      toast("Listing deleted", "success");
    } else {
      toast("Could not delete listing", "error");
    }
  };

  const updateRequest = async (id: string, status: "ACCEPTED" | "REJECTED" | "WITHDRAWN") => {
    const res = await fetch(`/api/requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast(`Request ${status.toLowerCase()}`, "success");
      loadAll();
    } else {
      toast("Could not update request", "error");
    }
  };

  const markAllRead = async () => {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      refreshUser();
      toast("All notifications marked as read", "success");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          city,
          occupation,
          bio,
          gender,
          foodPreference,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await refreshUser();
      toast("Profile updated!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const unreadNotifCount = notifications.filter((n) => !n.isRead).length;
  const pendingReceivedCount = receivedReqs.filter((r) => r.status === "PENDING").length;

  const tabs: { id: Tab; label: string; icon: typeof Home; count?: number }[] = [
    { id: "listings", label: "My Listings", icon: Home, count: myListings.length },
    { id: "requests", label: "Requests", icon: Users, count: pendingReceivedCount },
    { id: "favourites", label: "Saved", icon: Heart, count: favourites.length },
    { id: "notifications", label: "Alerts", icon: Bell, count: unreadNotifCount },
    { id: "profile", label: "Profile", icon: User },
  ];

  return (
    <PageFade className="mx-auto max-w-[1280px] px-5 py-6 md:px-14 md:py-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold text-[#171717] md:text-[30px]">
            Hi, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="text-sm text-[#6B6B6B]">
            Manage your rooms, join requests, saved listings and profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user && ["MODERATOR", "ADMIN", "SUPER_ADMIN"].includes(user.role) && (
            <Link href="/control-center" className="btn-outline">
              <Shield className="h-4 w-4" /> Control Center
            </Link>
          )}
          <Link href="/post" className="btn-primary">
            <Plus className="h-4 w-4" /> Post a room
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                router.replace(`/dashboard?tab=${t.id}`, { scroll: false });
              }}
              className={`chip min-h-[40px] px-4 text-[13px] ${
                active ? "chip-active" : ""
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
              {Boolean(t.count && t.count > 0) && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-white/25 text-white" : "bg-[#C81E32] text-white"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loadingData ? (
        <LoadingSpinner label="Loading your dashboard..." />
      ) : (
        <>
          {/* MY LISTINGS */}
          {tab === "listings" && (
            <div className="space-y-4">
              {myListings.length === 0 ? (
                <EmptyState
                  title="You haven't posted a room yet"
                  description="List your spare bedroom in 7 quick steps and reach roommates across Kerala."
                  action={
                    <Link href="/post" className="btn-primary">
                      Post your first room
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {myListings.map((room) => (
                    <div
                      key={room.id}
                      className="card-surface flex flex-col gap-3 p-4 sm:flex-row"
                    >
                      <div className="h-36 w-full shrink-0 overflow-hidden rounded-xl bg-[#FFF0F1] sm:h-auto sm:w-40">
                        <img
                          src={
                            room.photos?.[0]?.url ||
                            "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=600&q=80"
                          }
                          alt={room.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex flex-1 flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/rooms/${room.id}`}
                            className="text-base font-bold text-[#171717] hover:text-[#C81E32]"
                          >
                            {room.title}
                          </Link>
                          <span
                            className={`chip text-[11px] ${
                              room.status === "ACTIVE" ? "chip-active" : ""
                            }`}
                          >
                            {room.status}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-[#C81E32]">
                          {formatINR(room.monthlyRent)} /month
                        </div>
                        <div className="text-xs text-[#6B6B6B]">
                          {room.locality}, {room.city} · {room.viewCount} views ·{" "}
                          {room._count?.joinRequests || 0} requests
                        </div>
                        <div className="mt-auto flex flex-wrap gap-2 pt-2">
                          <Link
                            href={`/rooms/${room.id}/edit`}
                            className="btn-outline min-h-[36px] px-3 text-xs"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              updateListingStatus(
                                room.id,
                                room.status === "ACTIVE" ? "PAUSED" : "ACTIVE"
                              )
                            }
                            className="btn-outline min-h-[36px] px-3 text-xs"
                          >
                            {room.status === "ACTIVE" ? "Pause" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteListing(room.id)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#EEEEEE] px-3 text-xs font-semibold text-[#6B6B6B] hover:border-[#C81E32] hover:text-[#C81E32]"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* JOIN REQUESTS */}
          {tab === "requests" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#171717]">
                  Received requests ({receivedReqs.length})
                </h2>
                {receivedReqs.length === 0 ? (
                  <EmptyState
                    title="No incoming requests yet"
                    description="Requests from roommates interested in your rooms will show up here."
                  />
                ) : (
                  receivedReqs.map((r) => (
                    <div key={r.id} className="card-surface space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#171717]">
                            {r.applicant?.name || "Applicant"}
                          </div>
                          <div className="text-xs text-[#6B6B6B]">
                            {r.applicant?.occupation || "Seeker"} ·{" "}
                            {r.property.title}
                          </div>
                        </div>
                        <span className="chip">{r.status}</span>
                      </div>
                      <p className="text-sm text-[#6B6B6B]">{r.message}</p>
                      <div className="flex items-center justify-between text-xs text-[#6B6B6B]">
                        <span>Sent {formatRelativeTime(r.createdAt)}</span>
                        {r.moveInDate && (
                          <span>Move-in: {formatShortDate(r.moveInDate)}</span>
                        )}
                      </div>
                      {r.status === "PENDING" && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => updateRequest(r.id, "ACCEPTED")}
                            className="btn-primary min-h-[38px] flex-1 text-xs"
                          >
                            <Check className="h-3.5 w-3.5" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => updateRequest(r.id, "REJECTED")}
                            className="btn-outline min-h-[38px] flex-1 text-xs"
                          >
                            <X className="h-3.5 w-3.5" /> Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#171717]">
                  Sent requests ({sentReqs.length})
                </h2>
                {sentReqs.length === 0 ? (
                  <EmptyState
                    title="No sent requests"
                    description="Explore available rooms and send a short intro to the host."
                    action={
                      <Link href="/explore" className="btn-outline">
                        Explore rooms
                      </Link>
                    }
                  />
                ) : (
                  sentReqs.map((r) => (
                    <div key={r.id} className="card-surface space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/rooms/${r.property.id}`}
                            className="font-bold text-[#171717] hover:text-[#C81E32]"
                          >
                            {r.property.title}
                          </Link>
                          <div className="text-xs text-[#6B6B6B]">
                            {r.property.city} · {formatINR(r.property.monthlyRent)}/mo
                          </div>
                        </div>
                        <span
                          className={`chip ${
                            r.status === "ACCEPTED" ? "chip-active" : ""
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#6B6B6B]">{r.message}</p>
                      {r.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => updateRequest(r.id, "WITHDRAWN")}
                          className="btn-outline min-h-[36px] text-xs"
                        >
                          Withdraw request
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SAVED / FAVOURITES */}
          {tab === "favourites" && (
            <div>
              {favourites.length === 0 ? (
                <EmptyState
                  title="No saved rooms yet"
                  description="Tap the heart icon on any room listing to bookmark it here."
                  action={
                    <Link href="/explore" className="btn-primary">
                      Browse rooms
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {favourites.map((room) => (
                    <RoomCard
                      key={room.id}
                      property={room}
                      onFavouriteChange={(pid, isFav) => {
                        if (!isFav) {
                          setFavourites((prev) =>
                            prev.filter((item) => item.id !== pid)
                          );
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* NOTIFICATIONS */}
          {tab === "notifications" && (
            <div className="space-y-3">
              {unreadNotifCount > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="btn-outline min-h-[36px] text-xs"
                  >
                    Mark all as read
                  </button>
                </div>
              )}

              {notifications.length === 0 ? (
                <EmptyState
                  title="All caught up"
                  description="You have no notifications right now."
                />
              ) : (
                notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={n.link || "/dashboard"}
                    className={`card-surface flex items-start justify-between gap-3 p-4 transition hover:bg-[#FFF0F1]/50 ${
                      !n.isRead ? "ring-1 ring-[#C81E32]/25" : ""
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#171717]">
                        {!n.isRead && (
                          <span className="h-2 w-2 rounded-full bg-[#C81E32]" />
                        )}
                        {n.title}
                      </div>
                      <p className="text-xs text-[#6B6B6B]">{n.body}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-[#6B6B6B]">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </Link>
                ))
              )}
            </div>
          )}

          {/* PROFILE */}
          {tab === "profile" && (
            <div className="mx-auto max-w-xl">
              <form
                onSubmit={handleSaveProfile}
                className="card-surface space-y-4 p-6"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-[#171717]">
                      Profile settings
                    </h2>
                    <p className="text-xs text-[#6B6B6B]">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      router.push("/");
                    }}
                    className="btn-outline min-h-[38px] px-3 text-xs"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <label className="space-y-1 text-xs font-semibold">
                    <span>Full name</span>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-field"
                    />
                  </label>

                  <label className="space-y-1 text-xs font-semibold">
                    <span>Phone</span>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="input-field"
                    />
                  </label>

                  <label className="space-y-1 text-xs font-semibold">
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

                  <label className="space-y-1 text-xs font-semibold">
                    <span>Occupation</span>
                    <input
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder="Student or job role"
                      className="input-field"
                    />
                  </label>

                  <label className="space-y-1 text-xs font-semibold">
                    <span>Gender</span>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="input-field"
                    >
                      <option value="">Prefer not to say</option>
                      {GENDER_OPTIONS.filter((g) => g !== "Any").map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-semibold">
                    <span>Food preference</span>
                    <select
                      value={foodPreference}
                      onChange={(e) => setFoodPreference(e.target.value)}
                      className="input-field"
                    >
                      <option value="">Any</option>
                      {FOOD_OPTIONS.filter((f) => f !== "Any").map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-xs font-semibold">
                  <span>Short bio</span>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell future hosts and roommates a bit about yourself."
                    className="input-field h-auto py-3 text-sm"
                  />
                </label>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn-primary w-full"
                >
                  {savingProfile ? "Saving..." : "Save profile"}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </PageFade>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Opening dashboard..." />}>
      <DashboardContent />
    </Suspense>
  );
}
