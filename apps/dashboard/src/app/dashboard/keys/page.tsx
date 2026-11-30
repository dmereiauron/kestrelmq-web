import { redirect } from "next/navigation";

export default function DashboardKeysRedirectPage() {
  redirect("/dashboard/inbound#api-keys");
}
