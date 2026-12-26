import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Oscalytix | Sports Intelligence",
  description: "See Beyond the Score. Football tables, fixtures and AI match analysis.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}<footer className="bg-[#131C2B] p-6 text-center text-xs text-white/50">&copy; 2026 OscarmbahDevHub. All rights reserved. Football data by football-data.org.</footer></body>
    </html>
  );
}
