import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isCloudMode } from "@/config/deployment";
import { BillingView } from "./billing-view";

export default function BillingPage() {
  // Billing only exists on KestrelMQ Cloud; self-hosted deployments have no such route.
  if (!isCloudMode) notFound();
  return (
    <Suspense fallback={null}>
      <BillingView />
    </Suspense>
  );
}
