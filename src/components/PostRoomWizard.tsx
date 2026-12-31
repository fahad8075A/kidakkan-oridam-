"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ImagePlus, Trash2, UploadCloud } from "lucide-react";
import {
  AMENITIES,
  FOOD_OPTIONS,
  FURNISHING_OPTIONS,
  GENDER_OPTIONS,
  HOME_TYPES,
  KERALA_CITIES,
  OCCUPANT_TYPES,
  ROOM_TYPES,
} from "@/lib/brand";
import { formatINR } from "@/lib/format";
import type { PropertyDTO, PropertyPhotoDTO } from "@/types";
import { useApp } from "./Providers";

const STEP_TITLES = [
  "Location and home type",
  "Occupancy and availability",
  "Rent and deposit",
  "Preferences and house rules",
  "Amenities and description",
  "Property photos",
  "Review and publish",
];

interface WizardProps {
  existing?: PropertyDTO;
}

export function PostRoomWizard({ existing }: WizardProps) {
  const router = useRouter();
  const { user, authLoading, toast } = useApp();

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Step 1
  const [city, setCity] = useState(existing?.city || "Kozhikode");
  const [locality, setLocality] = useState(existing?.locality || "");
  const [address, setAddress] = useState(existing?.address || "");
  const [homeType, setHomeType] = useState(existing?.homeType || "3 BHK");
  const [roomType, setRoomType] = useState<"Single" | "Shared">(
    existing?.roomType === "Shared" ? "Shared" : "Single"
  );

  // Step 2
  const [totalBedrooms, setTotalBedrooms] = useState(
    String(existing?.totalBedrooms ?? 3)
  );
  const [currentOccupants, setCurrentOccupants] = useState(
    String(existing?.currentOccupants ?? 2)
  );
  const [roomsAvailable, setRoomsAvailable] = useState(
    String(existing?.roomsAvailable ?? 1)
  );
  const [availableFrom, setAvailableFrom] = useState(
    existing?.availableFrom
      ? existing.availableFrom.slice(0, 10)
      : new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [whoLivesHere, setWhoLivesHere] = useState(
    existing?.whoLivesHere || ""
  );

  // Step 3 (matches MPost.dc.html!)
  const [monthlyRent, setMonthlyRent] = useState(
    existing ? String(existing.monthlyRent) : "5000"
  );
  const [securityDeposit, setSecurityDeposit] = useState(
    existing ? String(existing.securityDeposit) : ""
  );

  // Step 4
  const [genderPreference, setGenderPreference] = useState(
    existing?.genderPreference || "Any"
  );
  const [occupantType, setOccupantType] = useState(
    existing?.occupantType || "Any"
  );
  const [furnishing, setFurnishing] = useState(
    existing?.furnishing || "Furnished"
  );
  const [foodPreference, setFoodPreference] = useState(
    existing?.foodPreference || "Any"
  );
  const [houseRules, setHouseRules] = useState(existing?.houseRules || "");

  // Step 5
  const [title, setTitle] = useState(existing?.title || "");
  const [description, setDescription] = useState(existing?.description || "");
  const [amenities, setAmenities] = useState<string[]>(
    existing?.amenities || ["Wi-Fi", "Kitchen"]
  );

  // Step 6
  const [photos, setPhotos] = useState<PropertyPhotoDTO[]>(
    existing?.photos || []
  );

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-md px-5 py-16">
        <div className="card-surface space-y-4 p-7 text-center">
          <h1 className="text-2xl font-bold text-[#171717]">
            Sign in to post your room
          </h1>
          <p className="text-sm text-[#6B6B6B]">
            Create a free account so you can manage your listing and receive join
            requests securely.
          </p>
          <Link href="/auth?next=/post" className="btn-primary w-full">
            Login · Sign up
          </Link>
        </div>
      </div>
    );
  }

  const toggleAmenity = (a: string) => {
    setAmenities((prev) =>
      prev.includes(a) ? prev.filter((item) => item !== a) : [...prev, a]
    );
  };

  const validateStep = (s: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (s === 1) {
      if (!city.trim()) nextErrors.city = "Choose a city.";
      if (locality.trim().length < 2)
        nextErrors.locality = "Enter your locality or neighbourhood.";
    } else if (s === 2) {
      const tb = Number(totalBedrooms);
      const co = Number(currentOccupants);
      const ra = Number(roomsAvailable);
      if (!Number.isFinite(tb) || tb < 1)
        nextErrors.totalBedrooms = "Enter total bedrooms (1 or more).";
      if (!Number.isFinite(co) || co < 0)
        nextErrors.currentOccupants = "Enter current occupants (0 or more).";
      if (!Number.isFinite(ra) || ra < 1)
        nextErrors.roomsAvailable = "At least 1 room must be free.";
      if (!availableFrom) nextErrors.availableFrom = "Select an available date.";
    } else if (s === 3) {
      const rent = Number(monthlyRent);
      if (!monthlyRent.trim() || !Number.isFinite(rent) || rent < 500)
        nextErrors.monthlyRent = "Enter a valid monthly rent (minimum ₹500).";
      if (securityDeposit.trim() === "" || Number(securityDeposit) < 0)
        nextErrors.securityDeposit = "Enter a deposit amount. Use 0 if none.";
    } else if (s === 5) {
      if (title.trim().length < 5)
        nextErrors.title = "Add a clear title (at least 5 characters).";
      if (description.trim().length < 20)
        nextErrors.description =
          "Describe the home and room (at least 20 characters).";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(7, s + 1));
    }
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (photos.length + files.length > 10) {
      toast("You can upload up to 10 photos.", "error");
      return;
    }

    setUploading(true);
    try {
      const uploaded: PropertyPhotoDTO[] = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/uploads", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        uploaded.push({
          url: data.url,
          alt: title || `${homeType} in ${city}`,
          sortOrder: photos.length + uploaded.length,
          isCover: photos.length === 0 && uploaded.length === 0,
        });
      }
      setPhotos((prev) => [...prev, ...uploaded]);
      toast(
        `Uploaded ${uploaded.length} photo${uploaded.length === 1 ? "" : "s"}`,
        "success"
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : "Image upload failed", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handlePublish = async () => {
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        city,
        locality: locality.trim(),
        address: address.trim(),
        homeType,
        roomType,
        totalBedrooms: Number(totalBedrooms),
        currentOccupants: Number(currentOccupants),
        roomsAvailable: Number(roomsAvailable),
        monthlyRent: Number(monthlyRent),
        securityDeposit: Number(securityDeposit || 0),
        availableFrom,
        genderPreference,
        occupantType,
        furnishing,
        foodPreference,
        amenities,
        houseRules: houseRules.trim(),
        whoLivesHere: whoLivesHere.trim(),
        photos: photos.map((p, i) => ({
          url: p.url,
          alt: p.alt || title.trim(),
          sortOrder: i,
          isCover: i === 0,
        })),
      };

      const url = existing
        ? `/api/properties/${existing.id}`
        : "/api/properties";
      const method = existing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save listing");

      toast(
        existing ? "Listing updated successfully!" : "Your room is now live!",
        "success"
      );
      router.push(`/rooms/${data.property.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to publish", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = Math.round((step / 7) * 100);

  return (
    <div className="mx-auto max-w-[540px] px-5 py-6 md:py-10">
      <div className="card-surface flex flex-col gap-5 p-6 md:p-8">
        {/* Progress header — exact match to MPost.dc.html */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[13px] font-bold text-[#C81E32]">
            <span>Step {step} of 7</span>
            <span className="text-xs font-medium text-[#6B6B6B]">
              {existing ? "Editing listing" : "Post a room"}
            </span>
          </div>
          <div className="overflow-hidden rounded-[9px] bg-[#FFF0F1]">
            <motion.div
              className="brand-gradient h-[6px] rounded-[9px]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>
        </div>

        <h1 className="text-[24px] font-bold leading-snug text-[#171717] md:text-[26px]">
          {STEP_TITLES[step - 1]}
        </h1>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4"
          >
            {step === 1 && (
              <>
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  City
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

                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  Locality
                  <input
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g. Mavoor Road, Kakkanad"
                    className={`input-field ${errors.locality ? "input-error" : ""}`}
                  />
                  {errors.locality && (
                    <span className="text-[12px] font-normal text-[#C81E32]">
                      {errors.locality}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  Street address (kept private until you accept a roommate)
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Optional landmark or building name"
                    className="input-field"
                  />
                </label>

                <div className="space-y-1.5">
                  <div className="text-[13px] font-semibold">Home type</div>
                  <div className="flex flex-wrap gap-2">
                    {HOME_TYPES.map((ht) => (
                      <button
                        key={ht}
                        type="button"
                        onClick={() => setHomeType(ht)}
                        className={`chip ${homeType === ht ? "chip-active" : ""}`}
                      >
                        {ht}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[13px] font-semibold">Room type</div>
                  <div className="flex gap-2">
                    {ROOM_TYPES.map((rt) => (
                      <button
                        key={rt}
                        type="button"
                        onClick={() => setRoomType(rt)}
                        className={`chip ${roomType === rt ? "chip-active" : ""}`}
                      >
                        {rt}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1.5 text-[12px] font-semibold">
                    Bedrooms
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={totalBedrooms}
                      onChange={(e) => setTotalBedrooms(e.target.value)}
                      className={`input-field ${errors.totalBedrooms ? "input-error" : ""}`}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-[12px] font-semibold">
                    Living now
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={currentOccupants}
                      onChange={(e) => setCurrentOccupants(e.target.value)}
                      className={`input-field ${errors.currentOccupants ? "input-error" : ""}`}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-[12px] font-semibold">
                    Rooms free
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={roomsAvailable}
                      onChange={(e) => setRoomsAvailable(e.target.value)}
                      className={`input-field ${errors.roomsAvailable ? "input-error" : ""}`}
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  Available from
                  <input
                    type="date"
                    value={availableFrom}
                    onChange={(e) => setAvailableFrom(e.target.value)}
                    className={`input-field ${errors.availableFrom ? "input-error" : ""}`}
                  />
                  {errors.availableFrom && (
                    <span className="text-[12px] font-normal text-[#C81E32]">
                      {errors.availableFrom}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  Who currently lives here?
                  <input
                    value={whoLivesHere}
                    onChange={(e) => setWhoLivesHere(e.target.value)}
                    placeholder="e.g. 2 working professionals, early risers, tidy spaces"
                    className="input-field"
                  />
                </label>
              </>
            )}

            {step === 3 && (
              <>
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  Monthly rent (₹)
                  <input
                    type="number"
                    min={500}
                    step={100}
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(e.target.value)}
                    className={`input-field text-[16px] ${
                      errors.monthlyRent ? "input-error" : ""
                    }`}
                  />
                  {errors.monthlyRent && (
                    <span className="text-[12px] font-normal text-[#C81E32]">
                      {errors.monthlyRent}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  Security deposit (₹)
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                    placeholder="Enter 0 if none"
                    className={`input-field text-[16px] ${
                      errors.securityDeposit ? "input-error" : ""
                    }`}
                  />
                  <span className="text-[12px] font-normal text-[#C81E32]">
                    {errors.securityDeposit ||
                      "Enter a deposit amount. Use 0 if none."}
                  </span>
                </label>
              </>
            )}

            {step === 4 && (
              <>
                <div className="space-y-1.5">
                  <div className="text-[13px] font-semibold">Gender preference</div>
                  <div className="flex flex-wrap gap-2">
                    {GENDER_OPTIONS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGenderPreference(g)}
                        className={`chip ${genderPreference === g ? "chip-active" : ""}`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[13px] font-semibold">Preferred roommates</div>
                  <div className="flex flex-wrap gap-2">
                    {OCCUPANT_TYPES.map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => setOccupantType(o)}
                        className={`chip ${occupantType === o ? "chip-active" : ""}`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[13px] font-semibold">Furnishing</div>
                  <div className="flex flex-wrap gap-2">
                    {FURNISHING_OPTIONS.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFurnishing(f)}
                        className={`chip ${furnishing === f ? "chip-active" : ""}`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[13px] font-semibold">Food preference</div>
                  <div className="flex flex-wrap gap-2">
                    {FOOD_OPTIONS.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFoodPreference(f)}
                        className={`chip ${foodPreference === f ? "chip-active" : ""}`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  House rules
                  <textarea
                    value={houseRules}
                    onChange={(e) => setHouseRules(e.target.value)}
                    rows={3}
                    placeholder="No smoking indoors · Guests by agreement · Quiet after 11 pm"
                    className="input-field h-auto py-3 text-sm"
                  />
                </label>
              </>
            )}

            {step === 5 && (
              <>
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  Listing title
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={`e.g. 1 room in a ${homeType}, ${city}`}
                    className={`input-field ${errors.title ? "input-error" : ""}`}
                  />
                  {errors.title && (
                    <span className="text-[12px] font-normal text-[#C81E32]">
                      {errors.title}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
                  About the home
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    placeholder="Describe natural light, nearby metro/bus stop, workspace, kitchen access, etc."
                    className={`input-field h-auto py-3 text-sm ${
                      errors.description ? "input-error" : ""
                    }`}
                  />
                  {errors.description && (
                    <span className="text-[12px] font-normal text-[#C81E32]">
                      {errors.description}
                    </span>
                  )}
                </label>

                <div className="space-y-2">
                  <div className="text-[13px] font-semibold">Amenities</div>
                  <div className="flex flex-wrap gap-2">
                    {AMENITIES.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleAmenity(a)}
                        className={`chip ${amenities.includes(a) ? "chip-active" : ""}`}
                      >
                        {amenities.includes(a) && <Check className="h-3 w-3" />}
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {step === 6 && (
              <div className="space-y-4">
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#FFD9DC] bg-[#FFF0F1]/60 p-7 text-center transition hover:border-[#C81E32]">
                  {uploading ? (
                    <UploadCloud className="h-8 w-8 animate-pulse text-[#C81E32]" />
                  ) : (
                    <ImagePlus className="h-8 w-8 text-[#C81E32]" />
                  )}
                  <span className="text-sm font-semibold text-[#171717]">
                    {uploading ? "Uploading photos..." : "Tap to upload room photos"}
                  </span>
                  <span className="text-xs text-[#6B6B6B]">
                    JPG, PNG, or WEBP · Up to 5 MB each · First photo becomes the cover
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploading}
                    onChange={handleUploadFiles}
                    className="sr-only"
                  />
                </label>

                {photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {photos.map((photo, idx) => (
                      <div
                        key={photo.url + idx}
                        className="group relative overflow-hidden rounded-xl bg-[#FFF0F1]"
                      >
                        <img
                          src={photo.url}
                          alt={photo.alt || "Uploaded room"}
                          className="h-28 w-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute left-2 top-2 rounded-full bg-[#C81E32] px-2 py-0.5 text-[10px] font-bold text-white">
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove photo"
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-[#C81E32]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-xs text-[#6B6B6B]">
                  Tip: You can publish now and add or replace photos later from your dashboard.
                </p>
              </div>
            )}

            {step === 7 && (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-2xl border border-[#EEEEEE] bg-[#FAFAFA]">
                  {photos[0] && (
                    <img
                      src={photos[0].url}
                      alt={title}
                      className="h-44 w-full object-cover"
                    />
                  )}
                  <div className="space-y-2 p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[22px] font-bold text-[#C81E32]">
                        {formatINR(Number(monthlyRent || 0))}
                        <span className="text-xs font-semibold"> /month</span>
                      </span>
                      <span className="text-xs text-[#6B6B6B]">
                        Deposit {formatINR(Number(securityDeposit || 0))}
                      </span>
                    </div>
                    <div className="text-base font-bold text-[#171717]">
                      {title || `${roomType} room in ${homeType}, ${city}`}
                    </div>
                    <div className="text-xs text-[#6B6B6B]">
                      {locality}, {city} · {homeType} · {currentOccupants} living ·{" "}
                      {roomsAvailable} free
                    </div>
                    <div className="text-xs text-[#6B6B6B]">
                      {genderPreference} · {furnishing} · {foodPreference} · From{" "}
                      {availableFrom}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {amenities.map((a) => (
                        <span key={a} className="chip">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Bottom navigation row — exact MPost.dc.html */}
        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => (step === 1 ? router.back() : setStep((s) => s - 1))}
            className="btn-outline"
          >
            Back
          </button>

          {step < 7 ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-primary flex-1"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handlePublish}
              className="btn-primary flex-1"
            >
              {submitting
                ? existing
                  ? "Saving..."
                  : "Publishing..."
                : existing
                ? "Save changes"
                : "Publish listing"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
