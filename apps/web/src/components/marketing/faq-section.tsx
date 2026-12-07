import { LANDING_FAQS } from "@/lib/marketing-content";
import { MarketingAction } from "./marketing-action";
import { SectionHeading } from "./section-heading";

export function FaqSection() {
  return (
    <section id="faq" aria-label="Frequently asked questions" className="scroll-mt-20 border-b border-border py-16 md:py-20">
      <div className="mx-auto grid max-w-[1440px] gap-9 px-5 sm:px-8 lg:grid-cols-[0.65fr_1.35fr] lg:gap-16 lg:px-12">
        <div>
          <SectionHeading eyebrow="A few details" title="Before your first event." description="The delivery guarantees, testing options, and hosting choices worth knowing." />
          <MarketingAction href="/docs" className="mt-5">Read the documentation</MarketingAction>
        </div>
        <div className="grid items-start gap-x-8 gap-y-7 sm:grid-cols-2">
          {LANDING_FAQS.map(item => (
            <article key={item.question} className="border-t border-border pt-5">
              <h3 className="text-sm font-medium leading-6 text-text-primary">{item.question}</h3>
              <p className="mt-2 text-[13px] leading-6 text-text-secondary">{item.answer}</p>
              <MarketingAction href={item.href} className="mt-2 text-xs">{item.link}</MarketingAction>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
