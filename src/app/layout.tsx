import type { ReactNode } from "react";
import { Fraunces, Inter, Literata, Noto_Sans_Myanmar, Noto_Serif_Myanmar } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const literata = Literata({ subsets: ["latin"], variable: "--font-literata" });
const myanmarSans = Noto_Sans_Myanmar({ subsets: ["myanmar"], weight: ["400", "500", "600"], variable: "--font-my-sans" });
const myanmarSerif = Noto_Serif_Myanmar({ subsets: ["myanmar"], weight: ["400", "500", "600"], variable: "--font-my-serif" });
const fonts = [inter, fraunces, literata, myanmarSans, myanmarSerif].map((font) => font.variable).join(" ");

export const metadata = { title: "Novelle" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
