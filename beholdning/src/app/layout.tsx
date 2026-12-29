import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beholdning",
  description: "Oversikt over aksjer, beholdning og følgelister.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nb">
      <body>{children}</body>
    </html>
  );
}
