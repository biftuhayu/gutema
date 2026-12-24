export const FINANCE_QUOTE_STORAGE_KEY = 'gutema.financeQuote';

export type FinanceQuote = {
  text: string;
  author: string;
  show: boolean;
};

export const DEFAULT_FINANCE_QUOTE: FinanceQuote = {
  text: 'An investment in knowledge pays the best interest.',
  author: 'Benjamin Franklin',
  show: true,
};

export function parseFinanceQuote(value: string | null): FinanceQuote {
  if (!value) return DEFAULT_FINANCE_QUOTE;
  try {
    const parsed = JSON.parse(value) as Partial<FinanceQuote>;
    return {
      text: typeof parsed.text === 'string' && parsed.text.trim()
        ? parsed.text.trim()
        : DEFAULT_FINANCE_QUOTE.text,
      author: typeof parsed.author === 'string' ? parsed.author.trim() : '',
      show: parsed.show !== false,
    };
  } catch {
    return DEFAULT_FINANCE_QUOTE;
  }
}
