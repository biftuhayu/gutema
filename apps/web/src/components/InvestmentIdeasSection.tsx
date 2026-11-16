import Link from "next/link";

const investmentIdeas = [
  {
    category: "Local business",
    title: "Start or expand a small business",
    description:
      "Test demand for a product or service with a small pilot before committing more capital.",
    research: "Customer demand, operating costs, permits, and cash flow.",
  },
  {
    category: "Agriculture",
    title: "Agriculture and livestock",
    description:
      "Explore a crop, livestock, or food-processing project suited to local conditions and buyers.",
    research: "Water and land access, seasonal risks, animal health, and market access.",
  },
  {
    category: "Property",
    title: "Property improvement or rental",
    description:
      "Evaluate a property purchase, renovation, or rental opportunity based on realistic costs.",
    research: "Ownership documents, location, maintenance, vacancy, and resale liquidity.",
  },
  {
    category: "Markets",
    title: "Diversified market investments",
    description:
      "Learn how regulated, diversified funds or fixed-income products work before choosing any provider.",
    research: "Fees, regulation, volatility, time horizon, and withdrawal terms.",
  },
  {
    category: "Skills",
    title: "Invest in skills or equipment",
    description:
      "Consider training or tools that could expand your earning capacity or improve a business.",
    research: "Credential value, total cost, time to benefit, and likely demand.",
  },
  {
    category: "Essential services",
    title: "Energy or community services",
    description:
      "Investigate a practical local service such as solar installation, water access, or logistics.",
    research: "Up-front costs, maintenance, permits, customers, and payback assumptions.",
  },
];

const dueDiligence = [
  "Protect essential expenses and emergency savings first.",
  "Verify ownership, licenses, and the provider independently.",
  "Compare all fees, taxes, maintenance costs, and exit options.",
  "Understand how much you could lose; avoid guaranteed-return promises.",
];

export function InvestmentIdeasSection() {
  return (
    <section
      id="investment"
      className="scroll-mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-sm sm:p-7"
      aria-labelledby="investment-ideas-heading"
    >
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">PLAN &amp; RESEARCH</p>
          <h2
            id="investment-ideas-heading"
            className="text-xl font-semibold"
          >
            Investment ideas
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">
            Explore possible areas to research, then compare them with your
            goals, timeline, and comfort with risk. These are starting points,
            not recommendations.
          </p>
        </div>
        <Link
          href="#saving"
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[var(--line)] px-4 py-2 text-sm font-semibold text-[var(--primary)] transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_6%,var(--surface))]"
        >
          Plan savings first
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {investmentIdeas.map(({ category, title, description, research }) => (
          <article
            key={title}
            className="rounded-xl border border-[var(--line)] p-4 sm:p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--primary)]">
              {category}
            </p>
            <h3 className="mt-2 font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              {description}
            </p>
            <p className="mt-4 border-t border-[var(--line)] pt-3 text-xs leading-5 text-[var(--muted)]">
              <span className="font-semibold text-[var(--ink)]">
                Research:
              </span>{" "}
              {research}
            </p>
          </article>
        ))}
      </div>

      <section
        className="mt-6 rounded-xl border border-[var(--line)] bg-[color-mix(in_srgb,var(--primary)_3%,var(--surface))] p-4 sm:p-5"
        aria-labelledby="investment-checklist-heading"
      >
        <h3 id="investment-checklist-heading" className="font-semibold">
          Before you commit
        </h3>
        <ul className="mt-3 grid gap-2 text-sm text-[var(--muted)] sm:grid-cols-2">
          {dueDiligence.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span
                className="mt-1.5 size-2 shrink-0 rounded-full bg-[var(--primary)]"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
