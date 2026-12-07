import { NotFoundPage } from "@kestrelmq/ui/components/ui/not-found-page";
import { WEB_URL } from "@kestrelmq/ui/config/site";

export default function NotFound() {
  return <NotFoundPage homeHref="/dashboard/deliveries" homeLabel="Back to dashboard" secondaryHref={WEB_URL} secondaryLabel="Visit website" />;
}
