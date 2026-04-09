"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard", icon: "⊞" },
  { href: "/brands", label: "Klanten", icon: "◈" },
  { href: "/brands/new", label: "Nieuwe klant", icon: "+" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <aside style={{
      position: "fixed",
      left: 0, top: 0,
      height: "100%",
      width: "220px",
      background: "linear-gradient(180deg, var(--black-2) 0%, var(--black-1) 100%)",
      borderRight: "1px solid var(--border)",
      display: "flex",
      flexDirection: "column",
      zIndex: 50,
    }}>
      {/* Gold top line */}
      <div style={{
        height: "1px",
        background: "linear-gradient(90deg, transparent, var(--gold-line), transparent)",
        flexShrink: 0,
      }} />

      {/* Logo */}
      <div style={{ padding: "24px 20px 20px", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            width: "32px", height: "32px",
            borderRadius: "9px",
            background: "linear-gradient(135deg, var(--gold-muted), var(--gold-dim))",
            border: "1px solid rgba(201,168,76,0.25)",
            display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0,
            boxShadow: "0 4px 12px rgba(201,168,76,0.12)",
          }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--gold-bright)" }}>CW</span>
          </div>
          <div>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: "15px", color: "var(--text)", lineHeight: 1.2, letterSpacing: "-0.01em" }}>
              Clickwave
            </div>
            <div style={{ fontSize: "10px", color: "var(--text-dim)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Barneveld
            </div>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: "1px", background: "var(--border-sub)", margin: "0 20px", flexShrink: 0 }} />

      {/* Nav */}
      <nav style={{ padding: "12px 10px", flex: 1, display: "flex", flexDirection: "column", gap: "2px" }}>
        <div style={{
          fontSize: "9.5px",
          fontWeight: 600,
          color: "var(--text-dim)",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          padding: "0 10px",
          marginBottom: "6px",
        }}>
          Menu
        </div>
        {links.map(link => {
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
                color: isActive ? "var(--gold-bright)" : "var(--text-muted)",
                background: isActive ? "rgba(201,168,76,0.08)" : "transparent",
                border: isActive ? "1px solid rgba(201,168,76,0.12)" : "1px solid transparent",
                textDecoration: "none",
                transition: "all 0.15s",
                position: "relative",
              }}
              onMouseEnter={e => {
                if (!isActive) {
                  e.currentTarget.style.color = "var(--text)";
                  e.currentTarget.style.background = "rgba(255,255,255,0.03)";
                }
              }}
              onMouseLeave={e => {
                if (!isActive) {
                  e.currentTarget.style.color = "var(--text-muted)";
                  e.currentTarget.style.background = "transparent";
                }
              }}
            >
              {isActive && (
                <span style={{
                  position: "absolute",
                  left: 0, top: "50%",
                  transform: "translateY(-50%)",
                  width: "2px", height: "14px",
                  borderRadius: "0 2px 2px 0",
                  background: "var(--gold)",
                }} />
              )}
              <span style={{ fontSize: "14px", opacity: isActive ? 1 : 0.5 }}>{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div style={{
        padding: "12px 20px 16px",
        borderTop: "1px solid var(--border-sub)",
      }}>
        <div style={{ fontSize: "10px", color: "var(--text-dim)", letterSpacing: "0.04em" }}>
          clickwave.nl — Barneveld
        </div>
      </div>
    </aside>
  );
}
