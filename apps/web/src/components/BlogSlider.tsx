'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { SliderPhoto } from '@/lib/types';

export function BlogSlider({ slides, manageHref }: { slides: SliderPhoto[]; manageHref?: string }) {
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
      <header className="blog-slider-heading">
        <div>
          <p className="eyebrow">FEATURED MOMENTS</p>
        </div>
        {manageHref && (
          <Link className="blog-slider-manage" href={manageHref}>
            Manage slides <span aria-hidden="true">↗</span>
          </Link>
        )}
      </header>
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
        <div className="blog-slider-copy">
          <p className="eyebrow">
            {new Date(activeSlide.createdAt).toLocaleDateString('en-GB', {
              dateStyle: 'long',
              timeZone: 'Africa/Addis_Ababa',
            })}
          </p>
          <h2>{activeSlide.photoTitle}</h2>
          {activeSlide.photoDescription && (
            <p className="blog-slider-description">{activeSlide.photoDescription}</p>
          )}
        </div>
        {slides.length > 1 && (
          <>
            <button
              className="blog-slider-arrow blog-slider-arrow-previous"
              type="button"
              aria-label="Previous slide"
              onClick={() => goTo(activeIndex - 1)}
            >
              ‹
            </button>
            <button
              className="blog-slider-arrow blog-slider-arrow-next"
              type="button"
              aria-label="Next slide"
              onClick={() => goTo(activeIndex + 1)}
            >
              ›
            </button>
          </>
        )}
      </article>
      <div className="blog-slider-controls">
        <span className="blog-slider-count">
          {String(activeIndex + 1).padStart(2, '0')} <span aria-hidden="true">/</span> {String(slides.length).padStart(2, '0')}
        </span>
        {slides.length > 1 && (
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
        )}
        {slides.length > 1 && (
          <button
            className="blog-slider-pause"
            type="button"
            aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
            aria-pressed={paused}
            onClick={() => setPaused((value) => !value)}
          >
            <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
            {paused ? 'Play' : 'Pause'}
          </button>
        )}
      </div>
    </section>
  );
}
