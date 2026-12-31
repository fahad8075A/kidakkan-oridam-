"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CarouselProps {
  children: React.ReactNode[];
  label: string;
  itemClassName?: string;
  gapClassName?: string;
}

export function Carousel({
  children,
  label,
  itemClassName = "w-[85%] sm:w-[48%] lg:w-[32%]",
  gapClassName = "gap-5",
}: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(children.length > 1);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
    const firstChild = el.firstElementChild as HTMLElement | null;
    if (firstChild) {
      const step = firstChild.offsetWidth + 20;
      const idx = Math.round(el.scrollLeft / step);
      setActiveIndex(Math.min(children.length - 1, Math.max(0, idx)));
    }
  }, [children.length]);

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [updateScrollState]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const firstChild = el.firstElementChild as HTMLElement | null;
    const step = firstChild ? firstChild.offsetWidth + 20 : el.clientWidth * 0.85;
    el.scrollBy({ left: step * direction, behavior: "smooth" });
  };

  const scrollToIndex = (index: number) => {
    const el = trackRef.current;
    if (!el) return;
    const target = el.children[index] as HTMLElement | undefined;
    if (target) {
      el.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByStep(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByStep(-1);
    }
  };

  if (children.length === 0) return null;

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      {/* Desktop arrow controls */}
      {canPrev && (
        <button
          type="button"
          onClick={() => scrollByStep(-1)}
          aria-label={`Previous ${label}`}
          className="absolute -left-4 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#171717] shadow-[0_8px_24px_rgba(23,23,23,0.14)] ring-1 ring-black/5 transition hover:bg-[#FFF0F1] hover:text-[#C81E32] md:flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      {canNext && (
        <button
          type="button"
          onClick={() => scrollByStep(1)}
          aria-label={`Next ${label}`}
          className="absolute -right-4 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#171717] shadow-[0_8px_24px_rgba(23,23,23,0.14)] ring-1 ring-black/5 transition hover:bg-[#FFF0F1] hover:text-[#C81E32] md:flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}

      {/* Scroll-snap track */}
      <div
        ref={trackRef}
        onScroll={updateScrollState}
        className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto pb-2 pt-1 ${gapClassName}`}
      >
        {children.map((child, idx) => (
          <div key={idx} className={`shrink-0 snap-start ${itemClassName}`}>
            {child}
          </div>
        ))}
      </div>

      {/* Pagination dots */}
      {children.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {children.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => scrollToIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={idx === activeIndex ? "true" : undefined}
              className={`h-2 rounded-full transition-all ${
                idx === activeIndex
                  ? "w-6 bg-[#C81E32]"
                  : "w-2 bg-[#FFD9DC] hover:bg-[#E53945]/60"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
