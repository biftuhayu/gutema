'use client';

import { useEffect, useState } from 'react';
import {
  DEFAULT_FINANCE_QUOTE,
  FINANCE_QUOTE_STORAGE_KEY,
  parseFinanceQuote,
  type FinanceQuote,
} from '@/lib/financeQuote';

export function FinanceQuoteCard() {
  const [quote, setQuote] = useState<FinanceQuote>(DEFAULT_FINANCE_QUOTE);

  useEffect(() => {
    const loadQuote = () => setQuote(parseFinanceQuote(
      window.localStorage.getItem(FINANCE_QUOTE_STORAGE_KEY),
    ));
    loadQuote();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === FINANCE_QUOTE_STORAGE_KEY || event.key === null) loadQuote();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  if (!quote.show) return null;
  return (
    <aside className="finance-quote-card" aria-label="Finance quote">
      <span className="finance-quote-mark" aria-hidden="true">“</span>
      <blockquote>{quote.text}</blockquote>
      {quote.author && <cite>— {quote.author}</cite>}
    </aside>
  );
}
