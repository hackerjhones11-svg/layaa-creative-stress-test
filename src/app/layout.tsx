import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["italic", "normal"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Layaa — Find your rhythm",
  description:
    "Layaa is a creative content company. We work out the tempo an audience already moves at, then put the brand on it.",
  openGraph: {
    title: "Layaa — Find your rhythm",
    description:
      "A creative content company working in the bar between a brand and the people it is talking to.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b2a2f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${newsreader.variable} ${mono.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
