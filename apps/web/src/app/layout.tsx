import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@kestrelmq/ui/components/ui/sonner";
import { PUBLIC_SITE_URL } from "@/lib/site-url";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const indexingDisabled = process.env.DISABLE_INDEXING === "true";

export const metadata: Metadata = {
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
