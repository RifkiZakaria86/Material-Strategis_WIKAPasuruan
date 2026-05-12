import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WIKA Beton — Dashboard Material Strategis",
  description: "Dashboard real-time monitoring nilai rupiah material strategis PT Wijaya Karya Beton",
  keywords: "WIKA Beton, material strategis, dashboard, monitoring",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
