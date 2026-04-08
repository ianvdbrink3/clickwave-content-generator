import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clickwave Content Generator",
  description: "WordPress content generator met AI",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl">
      <body className="min-h-screen bg-[#0a0f1a] text-gray-100">
        {children}
      </body>
    </html>
  );
}
