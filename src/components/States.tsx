"use client";

import React from "react";
import { AlertCircle, Inbox, Loader2 } from "lucide-react";

export function SkeletonCard() {
  return (
    <div className="card-surface overflow-hidden">
      <div className="h-[190px] w-full animate-pulse bg-[#FFF0F1]" />
      <div className="space-y-3 p-4">
        <div className="flex justify-between">
          <div className="h-6 w-28 animate-pulse rounded-lg bg-[#FFF0F1]" />
          <div className="h-4 w-20 animate-pulse rounded-lg bg-[#F3F3F3]" />
        </div>
        <div className="h-5 w-36 animate-pulse rounded-lg bg-[#F3F3F3]" />
        <div className="h-4 w-48 animate-pulse rounded-lg bg-[#F3F3F3]" />
        <div className="h-11 w-full animate-pulse rounded-xl bg-[#FFF0F1]" />
      </div>
    </div>
  );
}

export function LoadingSpinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-[#6B6B6B]">
      <Loader2 className="h-7 w-7 animate-spin text-[#C81E32]" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="card-surface flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F1] text-[#C81E32]">
        {icon || <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-lg font-bold text-[#171717]">{title}</h3>
      <p className="max-w-md text-sm text-[#6B6B6B]">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="card-surface flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F1] text-[#C81E32]">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-[#171717]">Something went wrong</h3>
      <p className="max-w-md text-sm text-[#6B6B6B]">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-outline mt-1">
          Try again
        </button>
      )}
    </div>
  );
}
