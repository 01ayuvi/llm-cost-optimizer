import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { APP_NAME, SITE_URL, TAGLINE } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const title = `${APP_NAME}: find out what your LLM bill could be`;
const description = `${TAGLINE} See what you could save by switching models, routing, caching and batching. Official prices, public benchmarks, no login.`;

// The preview images come from the opengraph-image.tsx files.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  openGraph: { type: "website", siteName: APP_NAME, title, description, url: "/" },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
