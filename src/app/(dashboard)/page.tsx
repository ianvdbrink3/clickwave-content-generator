"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BrandCard from "@/components/BrandCard";
import { BrandProfile } from "@/lib/types";

export default function Dashboard() {
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/brands")
      .then(res => res.json())
      .then(data => { setBrands(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = brands.filter(
    b => b.name.toLowerCase().includes(search.toLowerCase()) || b.websiteUrl.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">{brands.length} klant{brands.length !== 1 && "en"}</p>
        </div>
        <Link href="/brands/new" className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
          + Nieuwe klant
        </Link>
      </div>

      <input
        type="text"
        placeholder="Zoek klant..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full max-w-md mb-6 px-4 py-2.5 bg-[#1f2937] border border-gray-700 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
      />

      {loading ? (
        <p className="text-gray-500 animate-pulse">Laden...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-500 mb-4">{search ? "Geen klanten gevonden" : "Nog geen klanten toegevoegd"}</p>
          {!search && (
            <Link href="/brands/new" className="text-blue-400 hover:text-blue-300 text-sm">
              Voeg je eerste klant toe →
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(brand => <BrandCard key={brand.id} brand={brand} />)}
        </div>
      )}
    </div>
  );
}
