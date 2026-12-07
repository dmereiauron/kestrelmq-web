export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="max-w-2xl">
      <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-accent-primary">{eyebrow}</p>
      <h2 className="text-[28px] font-semibold leading-[1.18] tracking-[-0.025em] text-text-primary sm:text-[34px]">{title}</h2>
      {description && <p className="mt-4 max-w-xl text-sm leading-7 text-text-secondary sm:text-[15px]">{description}</p>}
    </header>
  );
}
