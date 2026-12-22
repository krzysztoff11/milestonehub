import type { Metadata } from "next";
import "./globals.css";

const FAVICON_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' stop-color='%2310b981'/%3E%3Cstop offset='100%25' stop-color='%2306b6d4'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='16' fill='%230f172a'/%3E%3Crect x='4' y='4' width='56' height='56' rx='13' fill='url(%23g)' fill-opacity='0.2' stroke='url(%23g)' stroke-width='3'/%3E%3Cpath d='M20 20h24M20 32h14' stroke='%23e2e8f0' stroke-width='4' stroke-linecap='round'/%3E%3Ccircle cx='22' cy='44' r='5' fill='%2310b981'/%3E%3Cpath d='M38 30l5 5 10-11' fill='none' stroke='%2334d399' stroke-width='4.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";

export const metadata: Metadata = {
  title: "MilestoneHub — Embedded Client Portal & Deliverable Approvals",
  description:
    "Deliverables, 1-click client sign-offs, revision caps, and timestamped approval logs embedded inside your community hub with zero PII.",
  icons: {
    icon: FAVICON_SVG,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" type="image/svg+xml" href={FAVICON_SVG} />
      </head>
      <body className="min-h-screen bg-[#0a0d12] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
