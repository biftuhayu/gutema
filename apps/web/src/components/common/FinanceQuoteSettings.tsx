'use client';

import { useEffect, useState } from 'react';
import {
  DEFAULT_FINANCE_QUOTE,
  FINANCE_QUOTE_STORAGE_KEY,
  parseFinanceQuote,
} from '@/lib/financeQuote';

export function FinanceQuoteSettings() {
  const [text, setText] = useState(DEFAULT_FINANCE_QUOTE.text);
  const [author, setAuthor] = useState(DEFAULT_FINANCE_QUOTE.author);
  const [show, setShow] = useState(true);

  useEffect(() => {
    const quote = parseFinanceQuote(window.localStorage.getItem(FINANCE_QUOTE_STORAGE_KEY));
    setText(quote.text);
    setAuthor(quote.author);
    setShow(quote.show);
  }, []);

  function saveQuote(nextText: string, nextAuthor: string, nextShow: boolean) {
    window.localStorage.setItem(FINANCE_QUOTE_STORAGE_KEY, JSON.stringify({
      text: nextText,
      author: nextAuthor,
      show: nextShow,
    }));
  }

  return (
    <div className="settings-preference-card finance-quote-settings">
      <label className="check">
        <input
          type="checkbox"
          checked={show}
          onChange={(event) => {
            setShow(event.currentTarget.checked);
            saveQuote(text, author, event.currentTarget.checked);
          }}
        />
        Show Finance dashboard quote
      </label>
      <label>
        Quote
        <textarea
          rows={3}
          value={text}
          onChange={(event) => setText(event.currentTarget.value)}
          onBlur={() => saveQuote(text, author, show)}
        />
      </label>
      <label>
        Attribution
        <input
          value={author}
          onChange={(event) => setAuthor(event.currentTarget.value)}
          onBlur={() => saveQuote(text, author, show)}
        />
      </label>
    </div>
  );
}
