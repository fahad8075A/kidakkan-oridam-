"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { PropertyDTO } from "@/types";
import { PostRoomWizard } from "@/components/PostRoomWizard";
import { ErrorState, LoadingSpinner } from "@/components/States";

export default function EditRoomPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<PropertyDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/properties/${id}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Unable to load listing for editing.");
        const data = await res.json();
        setProperty(data.property);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading listing..." />;
  if (error || !property) {
    return (
      <div className="mx-auto max-w-md px-5 py-12">
        <ErrorState message={error || "Listing not found"} />
      </div>
    );
  }

  return <PostRoomWizard existing={property} />;
}
