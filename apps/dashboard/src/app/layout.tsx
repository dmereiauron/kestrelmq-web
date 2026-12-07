import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "@kestrelmq/ui/components/ui/sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import { AuthProvider } from "@/lib/auth-context";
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

const indexingDisabled = process.env.DISABLE_INDEXING !== "false";

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon", sizes: "32x32 48x48" },
      { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/favicon-96.png", type: "image/png", sizes: "96x96" },
    ],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
  },

  ...(indexingDisabled && {
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: { index: false, follow: false },
    },
  }),
  title: "KestrelMQ Control Plane",
  description:
    "Operational control plane for guaranteed webhook, email, Telegram, and MCP event delivery.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${geistSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg-base text-text-primary">
        <QueryProvider>
          <AuthProvider>{children}</AuthProvider>
        </QueryProvider>
        <Toaster theme="dark" position="bottom-right" duration={4000} />
      </body>
    </html>
  );
}
