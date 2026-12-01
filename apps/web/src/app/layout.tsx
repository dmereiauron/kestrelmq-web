import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@kestrelmq/ui/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const indexingDisabled = process.env.DISABLE_INDEXING !== "false";

export const metadata: Metadata = {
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
    "Open-source (MIT) webhook and event delivery infrastructure with guaranteed at-least-once delivery to webhooks, email, Telegram, and MCP. Run it on KestrelMQ Cloud or self-host.",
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
