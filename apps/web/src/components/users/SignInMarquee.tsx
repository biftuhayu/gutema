'use client';

import { useEffect, useState } from 'react';
import type { SliderPhoto } from '@app/types';

export function SignInMarquee({ slides }: { slides: SliderPhoto[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (reducedMotion || isHovered || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isHovered, reducedMotion, slides.length]);

  const changeSlide = (offset: number) => {
    setActiveIndex((index) => (index + offset + slides.length) % slides.length);
  };
  const slide = slides[activeIndex];

  return (
    <section
      className="sign-in-marquee"
      aria-label="Featured photos"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <header className="sign-in-marquee-header" aria-live="polite">
        <h1>{slide.photoTitle}</h1>
      </header>
      <div className="sign-in-marquee-slide" key={slide.id}>
        <img
          src={slide.photoUrl}
          alt={slide.photoTitle}
          data-rotation={slide.rotation}
          style={{
            objectFit: slide.fitMode === 'fill' ? 'cover' : 'contain',
            objectPosition: `${slide.cropX}% ${slide.cropY}%`,
          }}
        />
      </div>
      {slide.photoDescription && (
        <p className="sign-in-marquee-description" aria-live="polite">{slide.photoDescription}</p>
      )}
      {slides.length > 1 && (
        <nav className="sign-in-marquee-arrows" aria-label="Photo navigation">
          <button type="button" onClick={() => changeSlide(-1)} aria-label="Previous photo">‹</button>
          <button type="button" onClick={() => changeSlide(1)} aria-label="Next photo">›</button>
        </nav>
      )}
    </section>
  );
}
