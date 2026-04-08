"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard", icon: "⊞" },
  { href: "/brands", label: "Klanten", icon: "◈" },
  { href: "/brands/new", label: "Nieuwe klant", icon: "⊕" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <aside style={{
      position: "fixed",
      left: 0,
      top: 0,
      height: "100%",
      width: "220px",
      background: "var(--bg-card)",
      borderRight: "1px solid var(--border-subtle)",
      padding: "24px 16px",
      display: "flex",
      flexDirection: "column",
      zIndex: 50,
    }}>
      {/* Logo */}
      <div style={{ marginBottom: "32px", padding: "0 8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            width: "30px",
            height: "30px",
            borderRadius: "8px",
            background: "linear-gradient(135deg, var(--accent), #8b5cf6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "11px",
            fontWeight: 700,
            color: "white",
            flexShrink: 0,
          }}>
            CW
          </div>
          <div>
            <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)", lineHeight: 1.2 }}>
              Clickwave
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", lineHeight: 1.2 }}>
              Content
            </div>
          </div>
        </div>
      </div>

      {/* Nav items */}
      <nav style={{ display: "flex", flexDirection: "column", gap: "2px", flex: 1 }}>
        <div style={{ fontSize: "10px", fontWeight: 600, color: "var(--text-dim)", letterSpacing: "0.08em", padding: "0 8px", marginBottom: "6px", textTransform: "uppercase" }}>
          Navigatie
        </div>
        {links.map((link) => {
          const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "8px 10px",
                borderRadius: "8px",
                fontSize: "13.5px",
                fontWeight: isActive ? 500 : 400,
                color: isActive ? "var(--text)" : "var(--text-muted)",
                background: isActive ? "var(--bg-elevated)" : "transparent",
                textDecoration: "none",
                transition: "all 0.1s",
                position: "relative",
              }}
            >
              {isActive && (
                <span style={{
                  position: "absolute",
                  left: 0,
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: "3px",
                  height: "16px",
                  borderRadius: "0 3px 3px 0",
                  background: "var(--accent)",
                }} />
              )}
              <span style={{ opacity: isActive ? 1 : 0.6, fontSize: "15px" }}>{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div style={{
        padding: "12px 10px",
        borderTop: "1px solid var(--border-subtle)",
        fontSize: "11px",
        color: "var(--text-dim)",
      }}>
        clickwave.nl
      </div>
    </aside>
  );
}
