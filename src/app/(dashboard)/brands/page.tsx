"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandProfile } from "@/lib/types";

export default function BrandsPage() {
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/brands")
      .then(res => res.json())
      .then(data => { setBrands(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-gray-500 animate-pulse">Laden...</p>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Brands</h1>
        <Link href="/brands/new" className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
          + Nieuwe klant
        </Link>
      </div>

      {brands.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-500 mb-4">Nog geen klanten toegevoegd</p>
          <Link href="/brands/new" className="text-blue-400 hover:text-blue-300 text-sm">Voeg je eerste klant toe →</Link>
        </div>
      ) : (
        <div className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-5 py-3 text-gray-400 font-medium">Naam</th>
                <th className="text-left px-5 py-3 text-gray-400 font-medium">Website</th>
                <th className="text-left px-5 py-3 text-gray-400 font-medium">WordPress</th>
                <th className="text-left px-5 py-3 text-gray-400 font-medium">Referenties</th>
                <th className="text-left px-5 py-3 text-gray-400 font-medium">Bijgewerkt</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {brands.map(brand => (
                <tr key={brand.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-5 py-3 font-medium text-white">{brand.name}</td>
                  <td className="px-5 py-3 text-gray-400">{brand.websiteUrl.replace(/^https?:\/\//, "")}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center gap-1.5 text-xs ${brand.wp.username ? "text-green-400" : "text-yellow-400"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${brand.wp.username ? "bg-green-400" : "bg-yellow-400"}`} />
                      {brand.wp.username ? "Verbonden" : "Niet ingesteld"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-400">{brand.referenceContent.length}</td>
                  <td className="px-5 py-3 text-gray-500 text-xs">{new Date(brand.updatedAt).toLocaleDateString("nl-NL")}</td>
                  <td className="px-5 py-3 text-right">
                    <Link href={`/brands/${brand.id}/generate`} className="text-blue-400 hover:text-blue-300 text-xs mr-3">Genereer</Link>
                    <Link href={`/brands/${brand.id}`} className="text-gray-400 hover:text-gray-300 text-xs">Bewerk</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
