'use client';

import { useEffect, useState } from 'react';
import type { SliderPhoto } from '@/lib/types';

export function BlogSlider({ slides }: { slides: SliderPhoto[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  if (slides.length === 0) return null;

  const activeSlide = slides[activeIndex];
  const goTo = (index: number) => setActiveIndex((index + slides.length) % slides.length);

  return (
    <section className="blog-slider panel" aria-label="Featured photos" aria-roledescription="carousel">
      <article className="blog-slider-slide" aria-live="polite">
        <div className="blog-slider-photo-frame">
          <img
            className="blog-slider-photo"
            src={activeSlide.photoUrl}
            alt={activeSlide.photoTitle}
            data-rotation={activeSlide.rotation}
            style={{ objectPosition: `${activeSlide.cropX}% ${activeSlide.cropY}%` }}
          />
        </div>
        <p className="eyebrow">
          Featured photo · {new Date(activeSlide.createdAt).toLocaleDateString('en-GB', { dateStyle: 'long' })}
        </p>
        <h2>{activeSlide.photoTitle}</h2>
        {activeSlide.photoDescription && <p className="section-copy">{activeSlide.photoDescription}</p>}
      </article>
      {slides.length > 1 && (
        <div className="blog-slider-controls">
          <button className="btn btn-secondary" type="button" aria-label="Previous slide" onClick={() => goTo(activeIndex - 1)}>‹</button>
          <div className="blog-slider-dots" aria-label="Choose slide">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                className={index === activeIndex ? 'blog-slider-dot is-active' : 'blog-slider-dot'}
                aria-label={`Show slide ${index + 1}: ${slide.photoTitle}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
          <button className="btn btn-secondary" type="button" aria-label="Next slide" onClick={() => goTo(activeIndex + 1)}>›</button>
          <button className="btn btn-secondary" type="button" onClick={() => setPaused((value) => !value)}>
            {paused ? 'Play' : 'Pause'}
          </button>
        </div>
      )}
    </section>
  );
}
