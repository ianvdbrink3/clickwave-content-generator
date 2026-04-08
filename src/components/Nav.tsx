"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard", icon: "◻" },
  { href: "/brands", label: "Brands", icon: "◆" },
  { href: "/brands/new", label: "Nieuwe klant", icon: "+" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-[#111827] border-r border-gray-800 p-6 flex flex-col">
      <div className="mb-10">
        <h1 className="text-xl font-bold tracking-tight">
          <span className="text-blue-500">CW</span> Content
        </h1>
        <p className="text-xs text-gray-500 mt-1">WordPress Content Generator</p>
      </div>

      <nav className="flex flex-col gap-1">
        {links.map((link) => {
          const isActive =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-blue-600/20 text-blue-400"
                  : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
              }`}
            >
              <span className="text-lg">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto pt-6 border-t border-gray-800">
        <p className="text-xs text-gray-600">Clickwave Content Generator</p>
      </div>
    </aside>
  );
}
