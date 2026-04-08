import Nav from "@/components/Nav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Nav />
      <main style={{
        flex: 1,
        marginLeft: "220px",
        padding: "40px 48px",
        maxWidth: "calc(100vw - 220px)",
      }}>
        {children}
      </main>
    </div>
  );
}
