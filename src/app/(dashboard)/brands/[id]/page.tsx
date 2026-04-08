"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import BrandForm from "@/components/BrandForm";
import { BrandProfile } from "@/lib/types";

export default function EditBrandPage() {
  const { id } = useParams<{ id: string }>();
  const [brand, setBrand] = useState<BrandProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/brands/${id}`)
      .then(res => {
        if (!res.ok) throw new Error("Brand niet gevonden");
        return res.json();
      })
      .then(data => { setBrand(data); setLoading(false); })
      .catch(err => { setError(err.message); setLoading(false); });
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-gray-500 animate-pulse">Laden...</p>
      </div>
    );
  }

  if (error || !brand) {
    return (
      <div className="bg-red-900/30 border border-red-800 rounded-xl p-4 text-red-300 text-sm max-w-md">
        {error || "Brand niet gevonden"}
      </div>
    );
  }

  return <BrandForm mode="edit" initialBrand={brand} />;
}
