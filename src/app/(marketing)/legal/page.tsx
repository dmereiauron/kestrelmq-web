import type { Metadata } from "next";
import { LegalTabs } from "@/components/marketing/legal-tabs";

export const metadata: Metadata = {
  title: "Legal, Privacy & Security — KestrelMQ",
  description:
    "KestrelMQ Privacy Policy, Terms of Service, AES-256-GCM encryption architecture, recursive PII redaction, and 7/30/90-day retention schedules.",
};

export default function LegalPage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 pt-10 pb-16 sm:px-8 md:pt-14 md:pb-20 lg:px-12 lg:pt-16 lg:pb-24">
      <LegalTabs />
    </div>
  );
}
