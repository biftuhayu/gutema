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
  {
    category: "Emergency planning",
    title: "Emergency fund",
    description:
      "Build accessible reserves for urgent expenses before taking on higher-risk investments.",
    research: "Essential monthly costs, three-to-six-month reserve target, and account liquidity.",
  },
  {
    category: "Protection",
    title: "Insurance and risk cover",
    description:
      "Review suitable health, life, property, and business cover to reduce avoidable financial shocks.",
    research: "Coverage limits, exclusions, premiums, deductibles, claims process, and provider reliability.",
  },
  {
    category: "Education",
    title: "Education or certification",
    description:
      "Choose a course or qualification that has a credible connection to income or career progress.",
    research: "Accreditation, fees, opportunity cost, job placement, and expected payback period.",
  },
  {
    category: "Community finance",
    title: "Savings groups or cooperatives",
    description:
      "Assess a transparent, governed savings or cooperative arrangement for shared goals.",
    research: "Membership rules, governance, audited records, withdrawal terms, and member protections.",
  },
  {
    category: "Retirement",
    title: "Long-term retirement planning",
    description:
      "Set aside funds for later life in a regulated, low-cost product with a suitable time horizon.",
    research: "Taxes, fees, vesting, portability, inflation, and retirement-income options.",
  },
  {
    category: "Cash management",
    title: "High-liquidity savings",
    description:
      "Keep short-term reserves in an accessible account while comparing inflation and interest rates.",
    research: "Liquidity, interest rate, deposit protection, withdrawal limits, and fees.",
  },
  {
    category: "Debt reduction",
    title: "Eliminate costly debt",
    description:
      "Target high-interest balances or build a repayment plan before allocating extra money elsewhere.",
    research: "Interest rates, penalties, minimum payments, cash flow, and refinancing risks.",
  },
  {
    category: "Tax planning",
    title: "Tax-efficient preparation",
    description:
      "Organize records and review eligible deductions or reliefs before making investment decisions.",
    research: "Tax status, filing deadlines, allowable expenses, relief eligibility, and professional advice.",
  },
  {
    category: "Digital services",
    title: "Freelance or online service",
    description:
      "Offer a marketable skill remotely, starting with a small portfolio and limited operating costs.",
    research: "Service demand, competition, platform fees, payment security, and time capacity.",
  },
  {
    category: "Green energy",
    title: "Solar or efficient-energy project",
    description:
      "Evaluate solar supply, installation, repair, or energy-efficiency work for a viable local market.",
    research: "Equipment quality, warranties, installation safety, permits, and maintenance revenue.",
  },
  {
    category: "Distribution",
    title: "Wholesale or local distribution",
    description:
      "Study supplying a useful product to nearby retailers or institutions through a controlled pilot.",
    research: "Supplier terms, transport, storage, margins, bad debt risk, and repeat demand.",
  },
  {
    category: "Home-based production",
    title: "Small-scale production",
    description:
      "Test a food, craft, or light-manufacturing product in quantities that match confirmed demand.",
    research: "Raw-material costs, hygiene or safety rules, packaging, unit economics, and pricing.",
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
