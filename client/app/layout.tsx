import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "../components/QueryProvider";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "ETB Money Manager",
  description: "Track ETB wallets, fixed costs, and safe-to-spend allowances",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="font-sans bg-[#F7F7F8] text-[#1F2937] antialiased">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
