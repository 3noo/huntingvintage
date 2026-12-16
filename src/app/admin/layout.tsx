import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin | Hunting Vintage",
  description:
    "Operations dashboard for Hunting Vintage orders, WhatsApp confirmations, and 1-of-1 archive inventory.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="min-h-screen bg-canvas text-ink font-sans">{children}</div>;
}
