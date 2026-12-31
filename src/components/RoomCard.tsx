"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, ShieldCheck } from "lucide-react";
import { FALLBACK_ROOM_IMAGE } from "@/lib/brand";
import { formatINR, formatShortDate } from "@/lib/format";
import type { PropertyDTO } from "@/types";
import { useApp } from "./Providers";

interface RoomCardProps {
  property: PropertyDTO;
  layout?: "grid" | "list";
  onFavouriteChange?: (propertyId: string, isFavourite: boolean) => void;
}

export function RoomCard({
  property,
  layout = "grid",
  onFavouriteChange,
}: RoomCardProps) {
  const { user, toast } = useApp();
  const [isFav, setIsFav] = useState(Boolean(property.isFavourite));
  const [savingFav, setSavingFav] = useState(false);

  const coverUrl =
    property.photos?.find((p) => p.isCover)?.url ||
    property.photos?.[0]?.url ||
    FALLBACK_ROOM_IMAGE;

  const toggleFav = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast("Sign in to save your favourite rooms.", "info");
      return;
    }
    if (savingFav) return;
    setSavingFav(true);
    const optimistic = !isFav;
    setIsFav(optimistic);
    try {
      const res = await fetch("/api/favourites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId: property.id }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setIsFav(Boolean(data.isFavourite));
      onFavouriteChange?.(property.id, Boolean(data.isFavourite));
      toast(
        data.isFavourite ? "Saved to favourites" : "Removed from favourites",
        "success"
      );
    } catch {
      setIsFav(!optimistic);
      toast("Could not update saved room", "error");
    } finally {
      setSavingFav(false);
    }
  };

  const isList = layout === "list";

  return (
    <article
      className={`card-surface-hover group flex overflow-hidden ${
        isList ? "flex-col sm:flex-row" : "h-full flex-col"
      }`}
    >
      {/* Photo */}
      <div
        className={`relative shrink-0 overflow-hidden bg-[#FFF0F1] ${
          isList ? "h-[200px] w-full sm:h-auto sm:w-[270px]" : "h-[190px] w-full"
        }`}
      >
        <Link href={`/rooms/${property.id}`} className="block h-full w-full">
          <img
            src={coverUrl}
            alt={property.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Verified host badge */}
        {property.host?.isVerified && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#C81E32] shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5" /> Verified
          </span>
        )}

        {/* Save button */}
        <button
          type="button"
          onClick={toggleFav}
          aria-label={isFav ? "Remove from saved rooms" : "Save room"}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#C81E32] shadow-sm transition hover:scale-105 active:scale-95"
        >
          <Heart className={`h-4 w-4 ${isFav ? "fill-[#C81E32]" : ""}`} />
        </button>
      </div>

      {/* Body — matches approved Main/Explore/MHome artboards */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        {property.isDemo && (
          <span className="w-fit rounded-full bg-[#FFF0F1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#C81E32]">
            Demo listing
          </span>
        )}
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-[22px] font-bold leading-tight text-[#C81E32]">
            {formatINR(property.monthlyRent)}
            <span className="text-[12px] font-semibold"> /month</span>
          </div>
          <div className="text-[12px] text-[#6B6B6B]">
            Deposit {formatINR(property.securityDeposit)}
          </div>
        </div>

        <Link
          href={`/rooms/${property.id}`}
          className="text-[16px] font-semibold leading-snug text-[#171717] transition hover:text-[#C81E32]"
        >
          {property.city}
          {property.locality ? (
            <span className="font-normal text-[#6B6B6B]"> · {property.locality}</span>
          ) : null}
        </Link>

        <div className="text-[13px] text-[#6B6B6B]">
          {property.homeType} · {property.currentOccupants} living ·{" "}
          {property.roomsAvailable} room{property.roomsAvailable === 1 ? "" : "s"} free
        </div>

        <div className="text-[13px] text-[#6B6B6B]">
          {property.genderPreference} · {property.furnishing} ·{" "}
          {formatShortDate(property.availableFrom)}
        </div>

        <div className="mt-auto pt-2">
          <Link
            href={`/rooms/${property.id}`}
            className="btn-outline w-full"
          >
            View details
          </Link>
        </div>
      </div>
    </article>
  );
}
