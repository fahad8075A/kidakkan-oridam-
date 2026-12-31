"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, Plus, ShieldCheck, X } from "lucide-react";
import {
  FOOD_OPTIONS,
  GENDER_OPTIONS,
  HABIT_OPTIONS,
  KERALA_CITIES,
  ROOM_TYPES,
} from "@/lib/brand";
import { formatINR, getInitials } from "@/lib/format";
import type { RoommateProfileDTO } from "@/types";
import { useApp } from "@/components/Providers";
import { EmptyState, LoadingSpinner } from "@/components/States";
import { PageFade } from "@/components/MotionPrimitives";

export default function RoommatesPage() {
  const router = useRouter();
  const { user, toast } = useApp();

  const [city, setCity] = useState("All");
  const [occupationType, setOccupationType] = useState("Any");
  const [food, setFood] = useState("Any");
  const [profiles, setProfiles] = useState<RoommateProfileDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Roommate profile form state
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [formCity, setFormCity] = useState("Kochi");
  const [localities, setLocalities] = useState("");
  const [budgetMin, setBudgetMin] = useState("4000");
  const [budgetMax, setBudgetMax] = useState("8000");
  const [roomPref, setRoomPref] = useState("Single");
  const [genderPref, setGenderPref] = useState("Any");
  const [foodPref, setFoodPref] = useState("Any");
  const [occType, setOccType] = useState("Professionals");
  const [habits, setHabits] = useState<string[]>(["Non-smoker", "Tidy shared spaces"]);
  const [saving, setSaving] = useState(false);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (city !== "All") sp.set("city", city);
      if (occupationType !== "Any") sp.set("occupationType", occupationType);
      if (food !== "Any") sp.set("food", food);
      const res = await fetch(`/api/roommates?${sp.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setProfiles(data.items || []);
    } catch {
      toast("Failed to load roommate profiles.", "error");
    } finally {
      setLoading(false);
    }
  }, [city, occupationType, food, toast]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const handleMessage = async (recipientId: string, name: string) => {
    if (!user) {
      toast("Sign in to message potential roommates.", "info");
      router.push("/auth?next=/roommates");
      return;
    }
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientId,
          initialMessage: `Hi ${name.split(" ")[0]}, I saw your roommate profile on KIDAKKAN ORIDAM and would love to connect!`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/messages?c=${data.conversationId}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not start chat", "error");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/roommates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline,
          bio,
          city: formCity,
          localities,
          budgetMin: Number(budgetMin),
          budgetMax: Number(budgetMax),
          roomPreference: roomPref,
          genderPreference: genderPref,
          foodPreference: foodPref,
          occupationType: occType,
          habits,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save profile");
      toast("Your roommate profile is live!", "success");
      setModalOpen(false);
      loadProfiles();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageFade className="mx-auto max-w-[1280px] px-5 py-8 md:px-14">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-[26px] font-bold text-[#171717] md:text-[32px]">
            Find Roommates
          </h1>
          <p className="text-sm text-[#6B6B6B]">
            Connect with students and professionals looking for shared homes in Kerala
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              router.push("/auth?next=/roommates");
              return;
            }
            setModalOpen(true);
          }}
          className="btn-primary shrink-0"
        >
          <Plus className="h-4 w-4" /> Post my roommate profile
        </button>
      </div>

      {/* Filters */}
      <div className="card-surface mb-6 flex flex-wrap items-center gap-4 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[#6B6B6B]">City:</span>
          {["All", ...KERALA_CITIES].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`chip ${city === c ? "chip-active" : ""}`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[#6B6B6B]">Who:</span>
          {["Any", "Students", "Professionals"].map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOccupationType(o)}
              className={`chip ${occupationType === o ? "chip-active" : ""}`}
            >
              {o}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[#6B6B6B]">Food:</span>
          {FOOD_OPTIONS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFood(f)}
              className={`chip ${food === f ? "chip-active" : ""}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Finding roommates..." />
      ) : profiles.length === 0 ? (
        <EmptyState
          title="No roommate profiles match"
          description="Try selecting another city or clearing filters."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((rm) => (
            <div key={rm.id} className="card-surface-hover flex flex-col gap-3 p-5">
              <div className="flex items-center gap-3">
                {rm.user.avatarUrl ? (
                  <img
                    src={rm.user.avatarUrl}
                    alt={rm.user.name}
                    className="h-12 w-12 rounded-2xl object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F1] text-sm font-bold text-[#C81E32]">
                    {getInitials(rm.user.name)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-[#171717]">
                    <span className="truncate">{rm.user.name}</span>
                    {rm.user.isVerified && (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#C81E32]" />
                    )}
                  </div>
                  <div className="text-xs text-[#6B6B6B]">
                    {rm.user.occupation || rm.occupationType} · {rm.city}
                  </div>
                </div>
              </div>

              <h3 className="text-sm font-bold text-[#171717]">{rm.headline}</h3>
              <p className="text-[13px] leading-relaxed text-[#6B6B6B]">{rm.bio}</p>

              <div className="flex flex-wrap gap-1.5">
                <span className="chip">
                  {formatINR(rm.budgetMin)}–{formatINR(rm.budgetMax)}
                </span>
                <span className="chip">{rm.roomPreference}</span>
                <span className="chip">{rm.genderPreference}</span>
                <span className="chip">{rm.foodPreference}</span>
              </div>

              {rm.habits.length > 0 && (
                <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6B6B6B]">
                  {rm.habits.slice(0, 4).map((h) => (
                    <span
                      key={h}
                      className="rounded-full border border-[#EEEEEE] px-2.5 py-0.5"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              )}

              <button
                type="button"
                disabled={user?.id === rm.userId}
                onClick={() => handleMessage(rm.userId, rm.user.name)}
                className="btn-outline mt-auto w-full"
              >
                <MessageSquare className="h-4 w-4" />
                {user?.id === rm.userId ? "Your profile" : "Message"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit roommate profile modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-[22px] bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#171717]">
                  My roommate profile
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1.5 text-[#6B6B6B] hover:bg-[#FFF0F1] hover:text-[#C81E32]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-3.5">
                <label className="block space-y-1 text-xs font-semibold">
                  <span>Headline</span>
                  <input
                    required
                    minLength={5}
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Designer looking for a quiet room in Kakkanad"
                    className="input-field"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold">
                  <span>About you</span>
                  <textarea
                    required
                    minLength={15}
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your schedule, lifestyle, and what kind of home you prefer."
                    className="input-field h-auto py-3 text-sm"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-semibold">
                    <span>City</span>
                    <select
                      value={formCity}
                      onChange={(e) => setFormCity(e.target.value)}
                      className="input-field"
                    >
                      {KERALA_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs font-semibold">
                    <span>Localities</span>
                    <input
                      value={localities}
                      onChange={(e) => setLocalities(e.target.value)}
                      placeholder="Kakkanad, Edappally"
                      className="input-field"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold">
                    <span>Min budget (₹)</span>
                    <input
                      type="number"
                      value={budgetMin}
                      onChange={(e) => setBudgetMin(e.target.value)}
                      className="input-field"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold">
                    <span>Max budget (₹)</span>
                    <input
                      type="number"
                      value={budgetMax}
                      onChange={(e) => setBudgetMax(e.target.value)}
                      className="input-field"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-semibold">
                    <span>Room preference</span>
                    <select
                      value={roomPref}
                      onChange={(e) => setRoomPref(e.target.value)}
                      className="input-field"
                    >
                      {["Any", ...ROOM_TYPES].map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs font-semibold">
                    <span>Gender preference</span>
                    <select
                      value={genderPref}
                      onChange={(e) => setGenderPref(e.target.value)}
                      className="input-field"
                    >
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs font-semibold">
                    <span>Food</span>
                    <select
                      value={foodPref}
                      onChange={(e) => setFoodPref(e.target.value)}
                      className="input-field"
                    >
                      {FOOD_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs font-semibold">
                    <span>I am a</span>
                    <select
                      value={occType}
                      onChange={(e) => setOccType(e.target.value)}
                      className="input-field"
                    >
                      <option value="Professionals">Working professional</option>
                      <option value="Students">Student</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold">Living habits</div>
                  <div className="flex flex-wrap gap-1.5">
                    {HABIT_OPTIONS.map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() =>
                          setHabits((prev) =>
                            prev.includes(h)
                              ? prev.filter((item) => item !== h)
                              : [...prev, h]
                          )
                        }
                        className={`chip ${habits.includes(h) ? "chip-active" : ""}`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" disabled={saving} className="btn-primary w-full">
                  {saving ? "Saving..." : "Publish roommate profile"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageFade>
  );
}
