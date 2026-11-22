'use client';

import { useState } from 'react';

type CustomSocialLink = { name: string; url: string };

export function CustomSocialLinksEditor({ links }: { links: CustomSocialLink[] }) {
  const [customLinks, setCustomLinks] = useState(links);

  const updateLink = (index: number, patch: Partial<CustomSocialLink>) => {
    setCustomLinks((current) => current.map((link, itemIndex) =>
      itemIndex === index ? { ...link, ...patch } : link,
    ));
  };

  const removeLink = (index: number) => {
    setCustomLinks((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  return (
    <section className="stack" aria-labelledby="custom-social-links-heading">
      <div>
        <h2 id="custom-social-links-heading">Other social links</h2>
        <p className="meta">Add up to 10 additional platforms. Each requires a name and HTTPS link.</p>
      </div>
      <input type="hidden" name="customSocialLinks" value={JSON.stringify(customLinks)} />
      {customLinks.map((link, index) => (
        <div className="custom-social-link-row" key={index}>
          <label>Platform name
            <input
              value={link.name}
              maxLength={40}
              onChange={(event) => updateLink(index, { name: event.currentTarget.value })}
              placeholder="For example, Threads"
            />
          </label>
          <label>Profile or contact URL
            <input
              type="url"
              value={link.url}
              maxLength={255}
              onChange={(event) => updateLink(index, { url: event.currentTarget.value })}
              placeholder="https://example.com/your-profile"
            />
          </label>
          <button className="btn btn-secondary" type="button" onClick={() => removeLink(index)}>
            Remove
          </button>
        </div>
      ))}
      <button
        className="btn btn-secondary"
        type="button"
        disabled={customLinks.length >= 10}
        onClick={() => setCustomLinks((current) => [...current, { name: '', url: '' }])}
      >
        Add another social link
      </button>
    </section>
  );
}
