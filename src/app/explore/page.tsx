"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X, Search } from "lucide-react";
import {
  AMENITIES,
  FOOD_OPTIONS,
  FURNISHING_OPTIONS,
  GENDER_OPTIONS,
  KERALA_CITIES,
  OCCUPANT_TYPES,
  ROOM_TYPES,
} from "@/lib/brand";
import { formatINR } from "@/lib/format";
import type { PropertyDTO } from "@/types";
import { RoomCard } from "@/components/RoomCard";
import { EmptyState, ErrorState, SkeletonCard } from "@/components/States";
import { PageFade } from "@/components/MotionPrimitives";

function ExploreContent() {
  const router = useRouter();
  const sp = useSearchParams();

  const [city, setCity] = useState(sp.get("city") || "All");
  const [locality, setLocality] = useState(sp.get("locality") || "");
  const [q, setQ] = useState(sp.get("q") || "");
  const [gender, setGender] = useState(sp.get("gender") || "Any");
  const [occupantType, setOccupantType] = useState(sp.get("occupantType") || "Any");
  const [roomType, setRoomType] = useState(sp.get("roomType") || "Any");
  const [furnishing, setFurnishing] = useState(sp.get("furnishing") || "Any");
  const [food, setFood] = useState(sp.get("food") || "Any");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    sp.get("amenities") ? sp.get("amenities")!.split(",").filter(Boolean) : []
  );
  const [maxRent, setMaxRent] = useState(Number(sp.get("maxRent") || "0"));
  const [sort, setSort] = useState(sp.get("sort") || "newest");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<PropertyDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const buildQuery = useCallback(
    (targetPage = page) => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (city && city !== "All") params.set("city", city);
      if (locality.trim()) params.set("locality", locality.trim());
      if (gender && gender !== "Any") params.set("gender", gender);
      if (occupantType && occupantType !== "Any")
        params.set("occupantType", occupantType);
      if (roomType && roomType !== "Any") params.set("roomType", roomType);
      if (furnishing && furnishing !== "Any") params.set("furnishing", furnishing);
      if (food && food !== "Any") params.set("food", food);
      if (selectedAmenities.length > 0)
        params.set("amenities", selectedAmenities.join(","));
      if (maxRent > 0) params.set("maxRent", String(maxRent));
      if (sort !== "newest") params.set("sort", sort);
      params.set("page", String(targetPage));
      params.set("limit", "12");
      return params;
    },
    [
      q,
      city,
      locality,
      gender,
      occupantType,
      roomType,
      furnishing,
      food,
      selectedAmenities,
      maxRent,
      sort,
      page,
    ]
  );

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = buildQuery(page);
      const res = await fetch(`/api/properties?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load listings");
      const data = await res.json();
      setItems(data.items || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      setError("We could not fetch rooms right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [buildQuery, page]);

  useEffect(() => {
    fetchRooms();
    const urlParams = buildQuery(page);
    urlParams.delete("limit");
    if (page === 1) urlParams.delete("page");
    router.replace(`/explore${urlParams.toString() ? `?${urlParams}` : ""}`, {
      scroll: false,
    });
  }, [fetchRooms, buildQuery, page, router]);

  const toggleAmenity = (amenity: string) => {
    setPage(1);
    setSelectedAmenities((prev) =>
      prev.includes(amenity)
        ? prev.filter((a) => a !== amenity)
        : [...prev, amenity]
    );
  };

  const resetFilters = () => {
    setCity("All");
    setLocality("");
    setQ("");
    setGender("Any");
    setOccupantType("Any");
    setRoomType("Any");
    setFurnishing("Any");
    setFood("Any");
    setSelectedAmenities([]);
    setMaxRent(0);
    setSort("newest");
    setPage(1);
  };

  const activeFilterCount =
    (city !== "All" ? 1 : 0) +
    (locality ? 1 : 0) +
    (gender !== "Any" ? 1 : 0) +
    (occupantType !== "Any" ? 1 : 0) +
    (roomType !== "Any" ? 1 : 0) +
    (furnishing !== "Any" ? 1 : 0) +
    (food !== "Any" ? 1 : 0) +
    (maxRent > 0 ? 1 : 0) +
    selectedAmenities.length;

  const filterPanel = (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[18px] font-bold text-[#171717]">Filters</h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#C81E32] hover:underline"
          >
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      {/* City */}
      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[#6B6B6B]">City</div>
        <div className="flex flex-wrap gap-1.5">
          {["All", ...KERALA_CITIES].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCity(c);
                setPage(1);
              }}
              className={`chip ${city === c ? "chip-active" : ""}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Gender */}
      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[#6B6B6B]">Gender</div>
        <div className="flex flex-wrap gap-1.5">
          {GENDER_OPTIONS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGender(g);
                setPage(1);
              }}
              className={`chip ${gender === g ? "chip-active" : ""}`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Who */}
      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[#6B6B6B]">Who</div>
        <div className="flex flex-wrap gap-1.5">
          {OCCUPANT_TYPES.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => {
                setOccupantType(o);
                setPage(1);
              }}
              className={`chip ${occupantType === o ? "chip-active" : ""}`}
            >
              {o}
            </button>
          ))}
        </div>
      </div>

      {/* Room */}
      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[#6B6B6B]">Room</div>
        <div className="flex flex-wrap gap-1.5">
          {["Any", ...ROOM_TYPES].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRoomType(r);
                setPage(1);
              }}
              className={`chip ${roomType === r ? "chip-active" : ""}`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Furnishing */}
      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[#6B6B6B]">Furnishing</div>
        <div className="flex flex-wrap gap-1.5">
          {["Any", ...FURNISHING_OPTIONS].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFurnishing(f);
                setPage(1);
              }}
              className={`chip ${furnishing === f ? "chip-active" : ""}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Food */}
      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[#6B6B6B]">Food</div>
        <div className="flex flex-wrap gap-1.5">
          {FOOD_OPTIONS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFood(f);
                setPage(1);
              }}
              className={`chip ${food === f ? "chip-active" : ""}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Amenities */}
      <div className="space-y-2">
        <div className="text-[12px] font-semibold text-[#6B6B6B]">Amenities</div>
        <div className="flex flex-wrap gap-1.5">
          {AMENITIES.slice(0, 7).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => toggleAmenity(a)}
              className={`chip ${selectedAmenities.includes(a) ? "chip-active" : ""}`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      {/* Locality */}
      <div className="space-y-2">
        <label className="block text-[12px] font-semibold text-[#6B6B6B]">
          Locality
          <input
            type="text"
            value={locality}
            onChange={(e) => {
              setLocality(e.target.value);
              setPage(1);
            }}
            placeholder="e.g. Kakkanad, Mavoor"
            className="input-field mt-1.5 h-10 text-sm"
          />
        </label>
      </div>

      {/* Max rent slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-semibold text-[#6B6B6B]">Max monthly rent</span>
          <span className="font-bold text-[#C81E32]">
            {maxRent > 0 ? formatINR(maxRent) : "Any"}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={25000}
          step={500}
          value={maxRent}
          onChange={(e) => {
            setMaxRent(Number(e.target.value));
            setPage(1);
          }}
          className="w-full accent-[#C81E32]"
        />
        <div className="flex justify-between text-[11px] text-[#6B6B6B]">
          <span>Any</span>
          <span>₹25,000+</span>
        </div>
      </div>
    </div>
  );

  return (
    <PageFade className="mx-auto max-w-[1280px] px-5 py-6 md:px-14 md:py-8">
      {/* Mobile search + filter bar */}
      <div className="mb-4 flex items-center gap-2 lg:hidden">
        <div className="flex flex-1 items-center gap-2 rounded-2xl bg-white px-3.5 py-2 shadow-[0_6px_20px_rgba(23,23,23,0.06)]">
          <Search className="h-4 w-4 text-[#6B6B6B]" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search city or locality"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setMobileFilterOpen(true)}
          className="btn-outline min-h-[42px] px-3.5"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-[#C81E32] px-1.5 py-0.5 text-[10px] text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex items-start gap-6">
        {/* Desktop left filter card — exact Explore.dc.html width (260px) */}
        <aside className="card-surface sticky top-[88px] hidden w-[264px] shrink-0 p-5 lg:block">
          {filterPanel}
        </aside>

        {/* Main listings */}
        <div className="min-w-0 flex-1 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-bold text-[#171717] md:text-[24px]">
                {loading
                  ? "Searching rooms..."
                  : `${total} room${total === 1 ? "" : "s"} in ${
                      city !== "All" ? city : "Kerala"
                    }`}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Desktop quick search */}
              <div className="hidden items-center gap-2 rounded-xl border border-[#EEEEEE] bg-white px-3 py-1.5 lg:flex">
                <Search className="h-4 w-4 text-[#6B6B6B]" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Keyword or locality"
                  className="w-40 bg-transparent text-sm outline-none"
                />
              </div>

              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort listings"
                className="h-9 rounded-full border border-[#EEEEEE] bg-white px-3.5 text-xs font-semibold text-[#171717] outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="rent_asc">Rent: Low to High</option>
                <option value="rent_desc">Rent: High to Low</option>
                <option value="popular">Most viewed</option>
                <option value="available">Available soonest</option>
              </select>

              {/* Grid / List toggle — exact Explore.dc.html pills */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLayout("grid")}
                  className={`chip ${layout === "grid" ? "chip-active" : ""}`}
                >
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setLayout("list")}
                  className={`chip ${layout === "list" ? "chip-active" : ""}`}
                >
                  List
                </button>
              </div>
            </div>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={fetchRooms} />
          ) : loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No rooms match your filters"
              description="Try widening your budget, picking another city, or clearing a few amenity chips."
              action={
                <button type="button" onClick={resetFilters} className="btn-primary">
                  Clear all filters
                </button>
              }
            />
          ) : (
            <>
              <div
                className={
                  layout === "grid"
                    ? "grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
                    : "flex flex-col gap-4"
                }
              >
                {items.map((room) => (
                  <RoomCard key={room.id} property={room} layout={layout} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn-outline min-h-[40px] px-4 text-xs"
                  >
                    Previous
                  </button>
                  <span className="px-3 text-xs font-semibold text-[#6B6B6B]">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-outline min-h-[40px] px-4 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile slide-over filters */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFilterOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="absolute bottom-0 right-0 top-0 flex w-[88%] max-w-sm flex-col bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#EEEEEE] px-5 py-4">
                <span className="text-base font-bold text-[#171717]">
                  Filter rooms
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="Close filters"
                  className="rounded-lg p-1.5 text-[#6B6B6B] hover:bg-[#FFF0F1] hover:text-[#C81E32]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">{filterPanel}</div>
              <div className="border-t border-[#EEEEEE] p-4">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="btn-primary w-full"
                >
                  Show {total} room{total === 1 ? "" : "s"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageFade>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-14">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
