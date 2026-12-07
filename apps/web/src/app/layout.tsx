import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "@kestrelmq/ui/components/ui/sonner";
import { PUBLIC_SITE_URL } from "@/lib/site-url";
import "./globals.css";

const geistSans = localFont({
  src: "../../../../packages/ui/src/fonts/Geist-Latin.woff2",
  display: "swap",
  weight: "100 900",
  variable: "--font-geist-sans",
});

const jetbrainsMono = localFont({
  src: "../../../../packages/ui/src/fonts/JetBrainsMono-Latin.woff2",
  display: "swap",
  weight: "100 800",
  variable: "--font-jetbrains-mono",
});

const indexingDisabled = process.env.DISABLE_INDEXING === "true";

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon", sizes: "32x32 48x48" },
      { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/favicon-96.png", type: "image/png", sizes: "96x96" },
    ],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
  },

  openGraph: {
    type: "website",
    siteName: "KestrelMQ",
    title: "KestrelMQ — Inspect, replay, self-host",
    description: "Open-source webhook and event delivery infrastructure.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "KestrelMQ — Inspect, replay, self-host" }],
  },
  twitter: { card: "summary_large_image", images: ["/opengraph-image"] },
  metadataBase: new URL(PUBLIC_SITE_URL),
  ...(indexingDisabled && {
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: { index: false, follow: false },
    },
  }),
  title: "KestrelMQ — Open-Source Webhook & Event Delivery Infrastructure",
  description:
    "MIT-licensed webhook and event delivery infrastructure with a PostgreSQL transactional outbox, BullMQ workers, HMAC-SHA256 rotation, and MCP tools. Self-host with Docker or run on KestrelMQ Cloud.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${geistSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg-base text-text-primary">
        {children}
        <Toaster theme="dark" position="bottom-right" duration={4000} />
      </body>
    </html>
  );
}
