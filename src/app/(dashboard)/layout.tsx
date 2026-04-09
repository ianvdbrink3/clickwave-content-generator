import Nav from "@/components/Nav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--black)" }}>
      <Nav />
      <main style={{
        flex: 1,
        marginLeft: "220px",
        padding: "48px 56px",
        maxWidth: "calc(100vw - 220px)",
        minHeight: "100vh",
      }}>
        {children}
      </main>
    </div>
  );
}
