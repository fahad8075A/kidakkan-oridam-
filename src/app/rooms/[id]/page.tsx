"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { FALLBACK_ROOM_IMAGE } from "@/lib/brand";
import { formatINR, formatShortDate, getInitials } from "@/lib/format";
import type { PropertyDTO } from "@/types";
import { useApp } from "@/components/Providers";
import { ErrorState, LoadingSpinner } from "@/components/States";
import { PageFade } from "@/components/MotionPrimitives";

export default function RoomDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, toast } = useApp();

  const [property, setProperty] = useState<PropertyDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestMsg, setRequestMsg] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [submittingReq, setSubmittingReq] = useState(false);
  const [contacting, setContacting] = useState(false);

  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Misleading information");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const loadProperty = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/properties/${id}`, { cache: "no-store" });
      if (!res.ok) {
        setError(res.status === 404 ? "This listing could not be found." : "Unable to load listing.");
        return;
      }
      const data = await res.json();
      setProperty(data.property);
    } catch {
      setError("Network error while loading room details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) loadProperty();
  }, [id, loadProperty]);

  if (loading) return <LoadingSpinner label="Loading room details..." />;
  if (error || !property) {
    return (
      <div className="mx-auto max-w-[960px] px-5 py-12">
        <ErrorState message={error || "Listing not found"} onRetry={loadProperty} />
      </div>
    );
  }

  const photos =
    property.photos.length > 0
      ? property.photos
      : [{ url: FALLBACK_ROOM_IMAGE, alt: property.title, sortOrder: 0, isCover: true }];

  const isOwner = user?.id === property.hostId;

  const toggleFavourite = async () => {
    if (!user) {
      toast("Please sign in to save rooms.", "info");
      router.push(`/auth?next=/rooms/${property.id}`);
      return;
    }
    try {
      const res = await fetch("/api/favourites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId: property.id }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setProperty((prev) =>
        prev ? { ...prev, isFavourite: Boolean(data.isFavourite) } : prev
      );
      toast(
        data.isFavourite ? "Room saved to favourites" : "Removed from favourites",
        "success"
      );
    } catch {
      toast("Could not update saved state.", "error");
    }
  };

  const handleContactHost = async () => {
    if (!user) {
      toast("Please sign in to message the host.", "info");
      router.push(`/auth?next=/rooms/${property.id}`);
      return;
    }
    if (isOwner) {
      router.push("/messages");
      return;
    }
    setContacting(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientId: property.hostId,
          propertyId: property.id,
          initialMessage: `Hi ${property.host?.name?.split(" ")[0] || "there"}, I'm interested in your listing "${property.title}". Is it still available?`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start chat");
      router.push(`/messages?c=${data.conversationId}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not start chat", "error");
    } finally {
      setContacting(false);
    }
  };

  const handleJoinRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push(`/auth?next=/rooms/${property.id}`);
      return;
    }
    setSubmittingReq(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: property.id,
          message: requestMsg,
          moveInDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send request");
      setProperty((prev) =>
        prev
          ? {
              ...prev,
              myRequest: {
                id: data.request.id,
                status: data.request.status,
                createdAt: data.request.createdAt,
              },
            }
          : prev
      );
      setRequestModalOpen(false);
      setRequestMsg("");
      toast("Join request sent to the host!", "success");
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Could not send join request",
        "error"
      );
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push(`/auth?next=/rooms/${property.id}`);
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: property.id,
          rating,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit review");
      toast("Review saved. Thank you!", "success");
      setReviewComment("");
      loadProperty();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push(`/auth?next=/rooms/${property.id}`);
      return;
    }
    setSubmittingReport(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "LISTING",
          propertyId: property.id,
          reason: reportReason,
          details: reportDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit report");
      toast("Report submitted for moderation review.", "success");
      setReportModalOpen(false);
      setReportDetails("");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to report listing", "error");
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <PageFade className="mx-auto max-w-[1280px] md:px-14 md:py-8">
      {/* Mobile swipeable gallery carousel (MDetails.dc.html) */}
      <div className="relative h-[280px] w-full overflow-hidden bg-[#FFF0F1] md:hidden">
        <img
          src={photos[activePhoto].url}
          alt={photos[activePhoto].alt || property.title}
          onClick={() => setLightboxOpen(true)}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#171717] shadow-sm"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
            {activePhoto + 1}/{photos.length}
          </span>
        </div>

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActivePhoto((p) => (p - 1 + photos.length) % photos.length)
              }
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#171717]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActivePhoto((p) => (p + 1) % photos.length)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#171717]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {/* Desktop 3-photo gallery — exact Details.dc.html layout */}
      <div className="mb-7 hidden gap-3 md:flex">
        <button
          type="button"
          onClick={() => {
            setActivePhoto(0);
            setLightboxOpen(true);
          }}
          className="relative flex-[2] overflow-hidden rounded-2xl bg-[#FFF0F1]"
        >
          <img
            src={photos[0].url}
            alt={photos[0].alt || property.title}
            className="h-[340px] w-full object-cover transition duration-500 hover:scale-[1.03]"
          />
        </button>

        <div className="flex flex-1 flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setActivePhoto(photos[1] ? 1 : 0);
              setLightboxOpen(true);
            }}
            className="relative overflow-hidden rounded-2xl bg-[#FFF0F1]"
          >
            <img
              src={(photos[1] || photos[0]).url}
              alt={(photos[1] || photos[0]).alt || "Room view"}
              className="h-[164px] w-full object-cover transition duration-500 hover:scale-[1.03]"
            />
          </button>
          <button
            type="button"
            onClick={() => {
              setActivePhoto(photos[2] ? 2 : 0);
              setLightboxOpen(true);
            }}
            className="relative overflow-hidden rounded-2xl bg-[#FFF0F1]"
          >
            <img
              src={(photos[2] || photos[0]).url}
              alt={(photos[2] || photos[0]).alt || "Living area"}
              className="h-[164px] w-full object-cover transition duration-500 hover:scale-[1.03]"
            />
            {photos.length > 3 && (
              <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white">
                +{photos.length - 3} photos
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main two-column layout */}
      <div className="flex flex-col gap-6 px-5 py-5 md:flex-row md:items-start md:gap-8 md:px-0 md:py-0">
        {/* Left Details Column */}
        <div className="flex flex-1 flex-col gap-6">
          {/* Mobile summary header matching MDetails.dc.html */}
          <div className="space-y-1.5 md:hidden">
            <div className="text-[26px] font-bold text-[#C81E32]">
              {formatINR(property.monthlyRent)}{" "}
              <span className="text-[14px] font-semibold">/month</span>
            </div>
            <div className="text-[15px] font-semibold text-[#171717]">
              {property.homeType} in {property.city} · Deposit{" "}
              {formatINR(property.securityDeposit)}
            </div>
            <div className="text-[13px] text-[#6B6B6B]">
              {property.currentOccupants} occupants · {property.roomsAvailable}{" "}
              bedroom free · {property.genderPreference} · From{" "}
              {formatShortDate(property.availableFrom)}
            </div>
          </div>

          {/* Desktop title */}
          <div className="hidden space-y-1 md:block">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C81E32]">
              <MapPin className="h-3.5 w-3.5" />
              {property.locality}, {property.city}
              {property.avgRating && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#FFF0F1] px-2.5 py-0.5 text-[#C81E32]">
                  <Star className="h-3 w-3 fill-[#C81E32]" />
                  {property.avgRating.toFixed(1)}
                </span>
              )}
            </div>
            <h1 className="text-[28px] font-bold leading-snug text-[#171717]">
              {property.title}
            </h1>
          </div>

          {/* About the home */}
          <section className="space-y-1.5">
            <h2 className="text-[18px] font-bold text-[#171717]">
              About the home
            </h2>
            <p className="text-[14px] leading-relaxed text-[#6B6B6B]">
              {property.description}
            </p>
          </section>

          {/* Who lives here */}
          <section className="space-y-1.5">
            <h2 className="text-[18px] font-bold text-[#171717]">
              Your future roommates
            </h2>
            <p className="text-[14px] text-[#6B6B6B]">
              {property.whoLivesHere ||
                `${property.currentOccupants} current occupant${
                  property.currentOccupants === 1 ? "" : "s"
                } · Preferred: ${property.occupantType} · ${
                  property.genderPreference
                } · Food: ${property.foodPreference}`}
            </p>
          </section>

          {/* Amenities pills */}
          {property.amenities.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-[18px] font-bold text-[#171717]">Amenities</h2>
              <div className="flex flex-wrap gap-2">
                {property.amenities.map((amenity) => (
                  <span key={amenity} className="chip">
                    {amenity}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* House rules */}
          {property.houseRules && (
            <section className="space-y-1.5">
              <h2 className="text-[18px] font-bold text-[#171717]">
                House rules
              </h2>
              <p className="text-[14px] text-[#6B6B6B]">{property.houseRules}</p>
            </section>
          )}

          {/* Location preview */}
          <section className="space-y-2">
            <h2 className="text-[18px] font-bold text-[#171717]">Location</h2>
            <p className="text-[14px] text-[#6B6B6B]">
              {property.address
                ? property.address
                : "Approximate area shown. Exact address shared by the host after accepting your request."}
            </p>
            <div className="flex h-[128px] items-center justify-between rounded-2xl bg-[#FFF0F1] px-6 text-[#C81E32]">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#171717]">
                    {property.locality}, {property.city}
                  </div>
                  <div className="text-xs text-[#6B6B6B]">
                    Kerala, India · Approximate neighbourhood radius
                  </div>
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${property.locality}, ${property.city}, Kerala`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline min-h-[38px] px-3.5 text-xs"
              >
                Open map
              </a>
            </div>
          </section>

          {/* Mobile action row matching MDetails.dc.html */}
          <div className="flex items-center gap-2.5 md:hidden">
            <button
              type="button"
              onClick={toggleFavourite}
              aria-label="Save room"
              className="btn-outline px-4"
            >
              <Heart
                className={`h-4 w-4 ${property.isFavourite ? "fill-[#C81E32]" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={handleContactHost}
              disabled={contacting}
              className="btn-outline px-4 text-xs"
            >
              Message
            </button>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  router.push(`/auth?next=/rooms/${property.id}`);
                  return;
                }
                setRequestModalOpen(true);
              }}
              disabled={isOwner || property.myRequest?.status === "PENDING"}
              className="btn-primary flex-1"
            >
              {isOwner
                ? "Your listing"
                : property.myRequest?.status === "PENDING"
                ? "Request pending"
                : property.myRequest?.status === "ACCEPTED"
                ? "Accepted ✓"
                : "Send join request"}
            </button>
          </div>

          {/* Reviews section */}
          <section className="space-y-4 border-t border-[#EEEEEE] pt-6">
            <h2 className="text-[18px] font-bold text-[#171717]">
              Reviews ({property.reviews?.length || 0})
            </h2>

            {property.reviews && property.reviews.length > 0 ? (
              <div className="space-y-3">
                {property.reviews.map((rev) => (
                  <div key={rev.id} className="card-surface space-y-2 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF0F1] text-xs font-bold text-[#C81E32]">
                          {getInitials(rev.author.name)}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-[#171717]">
                            {rev.author.name}
                          </div>
                          <div className="text-[11px] text-[#6B6B6B]">
                            {formatShortDate(rev.createdAt)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 text-[#C81E32]">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-[#C81E32]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#6B6B6B]">{rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#737373]">
                No reviews yet. Be the first to share your experience.
              </p>
            )}

            {user && !isOwner && (
              <form
                onSubmit={handleSubmitReview}
                className="card-surface space-y-3 p-4"
              >
                <div className="text-sm font-bold text-[#171717]">
                  Leave a review
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`Rate ${n} stars`}
                      className="p-0.5"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          n <= rating
                            ? "fill-[#C81E32] text-[#C81E32]"
                            : "text-[#DDDDDD]"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share what the room, host, and neighbourhood felt like..."
                  rows={2}
                  required
                  minLength={8}
                  className="input-field h-auto py-3 text-sm"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="btn-outline"
                >
                  {submittingReview ? "Posting..." : "Post review"}
                </button>
              </form>
            )}
          </section>
        </div>

        {/* Right sticky CTA card — exact Details.dc.html (320px) */}
        <aside className="card-surface sticky top-[88px] hidden w-[320px] shrink-0 flex-col gap-3 p-6 md:flex">
          <div className="text-[32px] font-bold leading-tight text-[#C81E32]">
            {formatINR(property.monthlyRent)}{" "}
            <span className="text-[14px] font-semibold">/month</span>
          </div>
          <div className="text-[13px] text-[#6B6B6B]">
            Deposit {formatINR(property.securityDeposit)} · Available{" "}
            {formatShortDate(property.availableFrom)}
          </div>

          {isOwner ? (
            <Link href={`/rooms/${property.id}/edit`} className="btn-primary w-full">
              Edit your listing
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    toast("Please sign in to send a join request.", "info");
                    router.push(`/auth?next=/rooms/${property.id}`);
                    return;
                  }
                  setRequestModalOpen(true);
                }}
                disabled={property.myRequest?.status === "PENDING"}
                className="btn-primary w-full"
              >
                {property.myRequest?.status === "PENDING"
                  ? "Join request pending"
                  : property.myRequest?.status === "ACCEPTED"
                  ? "Request accepted ✓"
                  : "Send join request"}
              </button>

              <button
                type="button"
                onClick={handleContactHost}
                disabled={contacting}
                className="btn-outline w-full"
              >
                {contacting ? "Opening chat..." : "Contact host"}
              </button>

              <button
                type="button"
                onClick={toggleFavourite}
                className="btn-outline w-full"
              >
                <Heart
                  className={`h-4 w-4 ${property.isFavourite ? "fill-[#C81E32]" : ""}`}
                />
                {property.isFavourite ? "Saved" : "Save"}
              </button>
            </>
          )}

          <div className="mt-2 flex items-center gap-2 border-t border-[#EEEEEE] pt-3 text-[13px] text-[#6B6B6B]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF0F1] text-xs font-bold text-[#C81E32]">
              {getInitials(property.host?.name || "Host")}
            </div>
            <div className="min-w-0">
              <div className="truncate font-semibold text-[#171717]">
                Host: {property.host?.name}
              </div>
              <div className="flex items-center gap-1 text-xs">
                {property.host?.isVerified ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-[#C81E32]" />
                    <span className="text-[#C81E32]">Verified host</span>
                  </>
                ) : (
                  <span>Not yet verified</span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                toast("Please sign in to report a listing.", "info");
                router.push(`/auth?next=/rooms/${property.id}`);
                return;
              }
              setReportModalOpen(true);
            }}
            className="text-center text-xs font-medium text-[#737373] hover:text-[#C81E32] hover:underline"
          >
            Report this listing
          </button>
        </aside>
      </div>

      {/* Join Request Modal */}
      <AnimatePresence>
        {requestModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRequestModalOpen(false)}
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 w-full max-w-md rounded-[22px] bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#171717]">
                  Send join request
                </h3>
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-[#6B6B6B] hover:bg-[#FFF0F1] hover:text-[#C81E32]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleJoinRequest} className="space-y-4">
                <label className="block space-y-1.5 text-sm font-semibold">
                  <span>Preferred move-in date (optional)</span>
                  <input
                    type="date"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="input-field"
                  />
                </label>
                <label className="block space-y-1.5 text-sm font-semibold">
                  <span>Introduce yourself to the host</span>
                  <textarea
                    value={requestMsg}
                    onChange={(e) => setRequestMsg(e.target.value)}
                    required
                    minLength={10}
                    rows={4}
                    placeholder="Hi! I work nearby, keep shared spaces clean, and would love to check out the room."
                    className="input-field h-auto py-3 text-sm"
                  />
                </label>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRequestModalOpen(false)}
                    className="btn-outline flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReq}
                    className="btn-primary flex-1"
                  >
                    {submittingReq ? "Sending..." : "Send request"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Listing Modal */}
      <AnimatePresence>
        {reportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReportModalOpen(false)}
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 w-full max-w-md rounded-[22px] bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#171717]">
                  Report listing
                </h3>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-[#737373] hover:bg-[#FFF0F1] hover:text-[#C81E32]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSubmitReport} className="space-y-4">
                <label className="block space-y-1.5 text-sm font-semibold">
                  <span>Reason</span>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="input-field"
                  >
                    <option>Misleading information</option>
                    <option>Suspected scam or fraud</option>
                    <option>Duplicate or spam listing</option>
                    <option>Inappropriate content</option>
                    <option>Other</option>
                  </select>
                </label>
                <label className="block space-y-1.5 text-sm font-semibold">
                  <span>Details (optional)</span>
                  <textarea
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    rows={3}
                    placeholder="Share any context that helps our moderation team review this."
                    className="input-field h-auto py-3 text-sm"
                  />
                </label>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="btn-outline flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="btn-primary flex-1"
                  >
                    {submittingReport ? "Submitting..." : "Submit report"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Lightbox Photo Carousel */}
      <AnimatePresence>
        {lightboxOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/92 p-4">
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close gallery"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setActivePhoto((p) => (p - 1 + photos.length) % photos.length)
              }
              aria-label="Previous image"
              className="absolute left-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <motion.img
              key={activePhoto}
              src={photos[activePhoto].url}
              alt={photos[activePhoto].alt || property.title}
              initial={{ opacity: 0.4, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-h-[82vh] max-w-[90vw] rounded-2xl object-contain"
            />
            <button
              type="button"
              onClick={() => setActivePhoto((p) => (p + 1) % photos.length)}
              aria-label="Next image"
              className="absolute right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
            <div className="absolute bottom-5 rounded-full bg-black/60 px-4 py-1.5 text-xs font-semibold text-white">
              {activePhoto + 1} / {photos.length}
            </div>
          </div>
        )}
      </AnimatePresence>
    </PageFade>
  );
}
