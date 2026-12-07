import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  alternates: { canonical: "https://app.kestrelmq.dev/login" },
};

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children;
}
