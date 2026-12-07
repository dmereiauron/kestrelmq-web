import { cloudStatus } from "@kestrelmq/ui/config/site";

/** Shared by visible FAQ copy and JSON-LD so search metadata describes the same page. */
export const LANDING_FAQS = [
  {
    question: "What does 202 Accepted actually mean?",
    answer: "The event and matched delivery rows are persisted. Workers handle dispatch and retries next. An event without matching routes creates no deliveries; terminal failures remain inspectable and replayable within retention. Receivers should tolerate duplicates.",
    href: "/docs/concepts/routing-rules",
    link: "Delivery lifecycle",
  },
  {
    question: "Do failed attempts count toward Cloud usage?",
    answer: "No. Cloud meters successfully completed deliveries. Retries and deliveries that end in the dead-letter queue do not consume the allowance. Self-hosted Core has no monthly delivery billing.",
    href: "/terms",
    link: "Billing terms",
  },
  {
    question: "Can I test without a public receiver?",
    answer: "Yes. The built-in Echo Sandbox simulates success, HTTP errors, rate limits and timeouts. Inspect the received request and signature check in your workspace, without setting up an external tunnel.",
    href: "/docs/concepts/testing-webhooks",
    link: "Test with Echo Sandbox",
  },
  {
    question: "Which languages are supported?",
    answer: "Official SDKs are available for TypeScript and Python, including Python sync and async clients. Both send events and verify webhook signatures. Other languages can use the REST API.",
    href: "/docs/sdk",
    link: "SDK reference",
  },
  {
    question: "Can I move between self-hosted and Cloud?",
    answer: "Event emission uses the same API contract with a different base URL and API key. Moving integrations, routes, templates, signing secrets and history is a separate migration.",
    href: "/docs/getting-started/docker-quickstart",
    link: "Self-hosting guide",
  },
  {
    question: cloudStatus === "beta" ? "Can I use KestrelMQ Cloud today?" : "How is Cloud priced?",
    answer: cloudStatus === "beta"
      ? "Managed Cloud is in limited beta while provisioning rolls out. Explore the demo and contact support to request access. Cloud handles hosting and is billed per workspace; self-hosting remains an option when you need to operate the engine yourself."
      : "Free includes 10,000 successful deliveries per month. Pro includes 500,000 for $39 monthly or $348 yearly, plus $8 per extra 100,000 deliveries. Billing is per workspace.",
    href: "/#pricing",
    link: "Hosting options",
  },
] as const;
