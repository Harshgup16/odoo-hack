import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Cormorant_Garamond } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ui",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Dayflow — Human Resource Management Atelier",
  description: "Dayflow HRMS — Every workday, held in quiet alignment.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${cormorant.variable} h-full`}>
      <body className="h-full bg-[#F8FAFC] text-[#1B1B24] font-sans antialiased selection:bg-[#E0F2FE] selection:text-[#1B1B24]">
        {children}
      </body>
    </html>
  );
}
