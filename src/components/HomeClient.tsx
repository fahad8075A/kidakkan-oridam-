"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import {
  HERO_SLIDES,
  KERALA_CITIES,
  POPULAR_LOCATIONS,
} from "@/lib/brand";
import { formatINR, getInitials } from "@/lib/format";
import type { PropertyDTO, RoommateProfileDTO } from "@/types";
import { Carousel } from "./Carousel";
import { RoomCard } from "./RoomCard";
import { ScrollReveal, StaggerContainer, StaggerItem } from "./MotionPrimitives";

export function HomeClient({
  featuredRooms,
  roommates,
}: {
  featuredRooms: PropertyDTO[];
  roommates: RoommateProfileDTO[];
}) {
  const router = useRouter();
  const [heroIndex, setHeroIndex] = useState(0);
  const [city, setCity] = useState("Kozhikode");
  const [locality, setLocality] = useState("");
  const [budget, setBudget] = useState("7000");
  const [mobileQuery, setMobileQuery] = useState("");

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  const currentSlide = HERO_SLIDES[heroIndex];

  const handleDesktopSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city && city !== "All") params.set("city", city);
    if (locality.trim()) params.set("locality", locality.trim());
    if (budget && budget !== "0") params.set("maxRent", budget);
    router.push(`/explore?${params.toString()}`);
  };

  const handleMobileSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (mobileQuery.trim()) params.set("q", mobileQuery.trim());
    router.push(`/explore?${params.toString()}`);
  };

  return (
    <div className="mx-auto max-w-[1280px]">
      {/* Hero section — exact gradient from Main.dc.html */}
      <section className="hero-gradient px-5 py-7 md:flex md:items-center md:gap-10 md:px-14 md:py-14">
        {/* Left copy + search */}
        <div className="flex flex-1 flex-col gap-5 md:flex-[1.28]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-3"
          >
            <h1 className="whitespace-pre-line text-[32px] font-bold leading-[1.12] tracking-tight text-[#171717] md:text-[54px] md:leading-[1.08]">
              {currentSlide.title}
            </h1>
            <p className="max-w-xl text-[15px] leading-relaxed text-[#6B6B6B] md:text-[18px]">
              {currentSlide.subtitle}
            </p>
          </motion.div>

          {/* Desktop Floating Search Card (Main.dc.html) */}
          <motion.form
            onSubmit={handleDesktopSearch}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="card-surface hidden flex-wrap items-center gap-2 p-3.5 md:flex lg:flex-nowrap"
          >
            <label className="flex flex-1 flex-col gap-0.5 border-r border-[#EEEEEE] px-3">
              <span className="text-[11px] font-semibold text-[#6B6B6B]">
                City
              </span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="bg-transparent text-[14px] font-semibold text-[#171717] outline-none"
              >
                <option value="All">All Kerala</option>
                {KERALA_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-1 flex-col gap-0.5 border-r border-[#EEEEEE] px-3">
              <span className="text-[11px] font-semibold text-[#6B6B6B]">
                Locality
              </span>
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="Any locality"
                className="bg-transparent text-[14px] font-semibold text-[#171717] placeholder:font-medium placeholder:text-[#6B6B6B]/70 outline-none"
              />
            </label>

            <label className="flex flex-1 flex-col gap-0.5 px-3">
              <span className="text-[11px] font-semibold text-[#6B6B6B]">
                Monthly budget
              </span>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="bg-transparent text-[14px] font-semibold text-[#171717] outline-none"
              >
                <option value="0">Any budget</option>
                <option value="5000">Up to ₹5,000</option>
                <option value="7000">Up to ₹7,000</option>
                <option value="10000">Up to ₹10,000</option>
                <option value="15000">Up to ₹15,000</option>
              </select>
            </label>

            <button type="submit" className="btn-primary shrink-0 px-6">
              Search rooms
            </button>
          </motion.form>

          {/* Mobile Search Card + Quick Chips (MHome.dc.html) */}
          <div className="space-y-3 md:hidden">
            <form
              onSubmit={handleMobileSearch}
              className="card-surface flex items-center gap-2 p-2.5 pl-4"
            >
              <Search className="h-4 w-4 shrink-0 text-[#6B6B6B]" />
              <input
                type="search"
                value={mobileQuery}
                onChange={(e) => setMobileQuery(e.target.value)}
                placeholder="Search city or locality"
                className="min-w-0 flex-1 bg-transparent text-[14px] text-[#171717] placeholder:text-[#6B6B6B] outline-none"
              />
              <button
                type="submit"
                className="btn-primary min-h-[38px] rounded-xl px-4 text-xs"
              >
                Go
              </button>
            </form>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              <Link
                href="/explore?maxRent=5000"
                className="chip chip-active"
              >
                Under ₹5k
              </Link>
              <Link href="/explore?furnishing=Furnished" className="chip">
                Furnished
              </Link>
              <Link href="/explore?gender=Any" className="chip">
                Any gender
              </Link>
              <Link href="/explore?gender=Female" className="chip">
                Female only
              </Link>
              <Link href="/explore?occupantType=Students" className="chip">
                Students
              </Link>
            </div>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <Link href="/post" className="btn-outline">
              Post a room
            </Link>
            <Link
              href="/roommates"
              className="text-sm font-semibold text-[#C81E32] hover:underline"
            >
              Browse roommate profiles →
            </Link>
          </div>
        </div>

        {/* Right Hero Image Carousel — 28px rounded */}
        <div className="relative mt-6 flex-1 md:mt-0">
          <div className="relative h-[240px] w-full overflow-hidden rounded-[24px] bg-[#FFF0F1] shadow-[0_14px_40px_rgba(200,30,50,0.12)] sm:h-[320px] md:h-[380px] md:rounded-[28px]">
            <AnimatePresence mode="wait">
              <motion.img
                key={heroIndex}
                src={currentSlide.image}
                alt={currentSlide.label}
                initial={{ opacity: 0.35, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.35, scale: 0.99 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full object-cover"
              />
            </AnimatePresence>

            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-white md:text-sm">
                  {currentSlide.label}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIndex(
                        (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                      )
                    }
                    aria-label="Previous hero slide"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#171717] transition hover:bg-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)
                    }
                    aria-label="Next hero slide"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#171717] transition hover:bg-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Hero pagination dots */}
          <div className="mt-3 flex justify-center gap-1.5">
            {HERO_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setHeroIndex(i)}
                aria-label={`Hero slide ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === heroIndex ? "w-6 bg-[#C81E32]" : "w-2 bg-[#FFD9DC]"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Featured Rooms Carousel */}
      <ScrollReveal className="px-5 py-10 md:px-14">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[22px] font-bold text-[#171717] md:text-[26px]">
              Featured rooms
            </h2>
            <p className="text-[13px] text-[#6B6B6B]">
              Handpicked shared homes available across Kerala
            </p>
          </div>
          <Link
            href="/explore"
            className="text-sm font-semibold text-[#C81E32] hover:underline"
          >
            See all →
          </Link>
        </div>

        <Carousel
          label="featured rooms"
          itemClassName="w-[86%] sm:w-[48%] lg:w-[32%]"
        >
          {featuredRooms.map((room) => (
            <RoomCard key={room.id} property={room} />
          ))}
        </Carousel>
      </ScrollReveal>

      {/* Popular Locations Carousel */}
      <ScrollReveal className="px-5 py-8 md:px-14">
        <div className="mb-5">
          <h2 className="text-[22px] font-bold text-[#171717] md:text-[26px]">
            Popular locations
          </h2>
          <p className="text-[13px] text-[#6B6B6B]">
            Explore shared rooms in Kerala&apos;s top student and IT hubs
          </p>
        </div>

        <Carousel
          label="popular locations"
          itemClassName="w-[74%] sm:w-[42%] lg:w-[24%]"
        >
          {POPULAR_LOCATIONS.map((loc) => (
            <Link
              key={loc.city}
              href={`/explore?city=${encodeURIComponent(loc.city)}`}
              className="card-surface-hover group block overflow-hidden"
            >
              <div className="relative h-[155px] overflow-hidden bg-[#FFF0F1]">
                <img
                  src={loc.image}
                  alt={loc.city}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <div className="flex items-center gap-1 text-[16px] font-bold">
                    <MapPin className="h-4 w-4 text-[#FFD9DC]" /> {loc.city}
                  </div>
                  <div className="truncate text-[11px] text-white/85">
                    {loc.subtitle}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </Carousel>
      </ScrollReveal>

      {/* How it works — clean 3-card strip */}
      <section className="px-5 py-10 md:px-14">
        <ScrollReveal className="mb-6">
          <h2 className="text-[22px] font-bold text-[#171717] md:text-[26px]">
            How it works
          </h2>
          <p className="text-[13px] text-[#6B6B6B]">
            Simple, transparent, and built directly between hosts and roommates
          </p>
        </ScrollReveal>

        <StaggerContainer className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              icon: Sparkles,
              title: "1. Search by lifestyle",
              desc: "Filter by Kerala city, locality, monthly budget, gender, furnishing, food preference and amenities.",
            },
            {
              icon: UserCheck,
              title: "2. Meet your future flatmates",
              desc: "Read house rules, check who currently lives there, and send a short join request directly.",
            },
            {
              icon: MessageSquare,
              title: "3. Chat and move in",
              desc: "Message the host securely inside KIDAKKAN ORIDAM, arrange a visit, and agree on move-in details.",
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <StaggerItem key={step.title}>
                <div className="card-surface flex h-full flex-col gap-3 p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF0F1] text-[#C81E32]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-[17px] font-bold text-[#171717]">
                    {step.title}
                  </h3>
                  <p className="text-[14px] leading-relaxed text-[#6B6B6B]">
                    {step.desc}
                  </p>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* Roommate Profiles Carousel */}
      {roommates.length > 0 && (
        <ScrollReveal className="px-5 py-8 md:px-14">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-[22px] font-bold text-[#171717] md:text-[26px]">
                Meet potential roommates
              </h2>
              <p className="text-[13px] text-[#6B6B6B]">
                Connect with verified students and working professionals
              </p>
            </div>
            <Link
              href="/roommates"
              className="text-sm font-semibold text-[#C81E32] hover:underline"
            >
              Browse all →
            </Link>
          </div>

          <Carousel
            label="roommate profiles"
            itemClassName="w-[84%] sm:w-[46%] lg:w-[32%]"
          >
            {roommates.map((rm) => (
              <div
                key={rm.id}
                className="card-surface-hover flex h-full flex-col gap-3 p-5"
              >
                <div className="flex items-center gap-3">
                  {rm.user.avatarUrl ? (
                    <img
                      src={rm.user.avatarUrl}
                      alt={rm.user.name}
                      loading="lazy"
                      className="h-12 w-12 rounded-2xl object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F1] text-sm font-bold text-[#C81E32]">
                      {getInitials(rm.user.name)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-bold text-[#171717]">
                      <span className="truncate">{rm.user.name}</span>
                      {rm.user.isVerified && (
                        <ShieldCheck className="h-4 w-4 shrink-0 text-[#C81E32]" />
                      )}
                    </div>
                    <div className="truncate text-xs text-[#6B6B6B]">
                      {rm.user.occupation || rm.occupationType} · {rm.city}
                    </div>
                  </div>
                </div>

                <p className="text-sm font-semibold text-[#171717]">
                  {rm.headline}
                </p>
                <p className="line-clamp-2 text-[13px] text-[#6B6B6B]">
                  {rm.bio}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  <span className="chip">
                    {formatINR(rm.budgetMin)}–{formatINR(rm.budgetMax)}
                  </span>
                  <span className="chip">{rm.foodPreference}</span>
                  <span className="chip">{rm.roomPreference}</span>
                </div>

                <Link
                  href="/roommates"
                  className="btn-outline mt-auto w-full"
                >
                  View profile
                </Link>
              </div>
            ))}
          </Carousel>
        </ScrollReveal>
      )}

      {/* Bottom CTA Band */}
      <ScrollReveal className="px-5 py-6 md:px-14">
        <div className="brand-gradient flex flex-col items-start justify-between gap-5 rounded-[24px] p-7 text-white shadow-[0_14px_34px_rgba(200,30,50,0.22)] md:flex-row md:items-center md:p-10">
          <div className="space-y-1.5">
            <h2 className="text-[24px] font-bold md:text-[30px]">
              Have a spare bedroom?
            </h2>
            <p className="max-w-lg text-sm text-white/90 md:text-base">
              List it in 7 quick steps and start receiving join requests from
              verified roommates directly.
            </p>
          </div>
          <Link
            href="/post"
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-xl bg-white px-6 text-sm font-bold text-[#C81E32] shadow-sm transition hover:bg-[#FFF0F1]"
          >
            Post your room free
          </Link>
        </div>
      </ScrollReveal>
    </div>
  );
}
