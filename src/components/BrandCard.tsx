import Link from "next/link";
import { BrandProfile } from "@/lib/types";

export default function BrandCard({ brand }: { brand: BrandProfile }) {
  const hasWpCredentials = brand.wp.username && brand.wp.applicationPassword;

  return (
    <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-white">{brand.name}</h3>
          <a
            href={brand.websiteUrl}
            target="_blank"
            rel="noopener"
            className="text-sm text-gray-500 hover:text-blue-400 transition-colors"
          >
            {brand.websiteUrl.replace(/^https?:\/\//, "")}
          </a>
        </div>
        <div
          className={`w-2.5 h-2.5 rounded-full mt-1.5 ${
            hasWpCredentials ? "bg-green-500" : "bg-yellow-500"
          }`}
          title={hasWpCredentials ? "WP verbonden" : "WP niet ingesteld"}
        />
      </div>

      <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
        <span
          className="w-3 h-3 rounded-sm inline-block"
          style={{ background: brand.style.primaryColor }}
        />
        <span>{brand.tone.formality}</span>
        <span>·</span>
        <span>{brand.referenceContent.length} referenties</span>
      </div>

      <div className="flex gap-2">
        <Link
          href={`/brands/${brand.id}/generate`}
          className="flex-1 text-center px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
        >
          Genereer content
        </Link>
        <Link
          href={`/brands/${brand.id}`}
          className="px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm rounded-lg transition-colors"
        >
          Bewerk
        </Link>
      </div>
    </div>
  );
}
