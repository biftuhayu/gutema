'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SliderPhoto } from '@app/types';

export function BlogSlider({ slides }: { slides: SliderPhoto[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [incomingLoaded, setIncomingLoaded] = useState(true);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const transitionTimeoutRef = useRef<number | null>(null);

  const goTo = useCallback((index: number) => {
    const nextIndex = (index + slides.length) % slides.length;
    if (nextIndex === activeIndex) return;

    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
      transitionTimeoutRef.current = null;
    }
    setPreviousIndex(activeIndex);
    setActiveIndex(nextIndex);
    setIncomingLoaded(false);
  }, [activeIndex, slides.length]);

  const finishTransition = useCallback(() => {
    setIncomingLoaded(true);
    if (previousIndex === null) return;

    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
    }
    transitionTimeoutRef.current = window.setTimeout(() => {
      setPreviousIndex(null);
      transitionTimeoutRef.current = null;
    }, 700);
  }, [previousIndex]);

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
      goTo(activeIndex + 1);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeIndex, goTo, paused, reducedMotion, slides.length]);

  useEffect(() => () => {
    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
    }
  }, []);

  if (slides.length === 0) return null;

  const activeSlide = slides[activeIndex];
  const previousSlide = previousIndex === null ? null : slides[previousIndex];
  const renderPhoto = (
    slide: SliderPhoto,
    className: string,
    onLoad?: () => void,
    isPrevious = false,
  ) => (
    <img
      key={slide.id}
      className={className}
      src={slide.photoUrl}
      alt={isPrevious ? '' : slide.photoTitle}
      aria-hidden={isPrevious || undefined}
      data-fit-mode={slide.fitMode}
      data-rotation={slide.rotation}
      style={{
        objectFit: slide.fitMode === 'fill' ? 'cover' : 'contain',
        objectPosition: `${slide.fitMode === 'fit' ? 100 : slide.cropX}% ${slide.cropY}%`,
      }}
      onLoad={onLoad}
      onError={onLoad}
    />
  );
  const renderCopy = (
    slide: SliderPhoto,
    className: string,
    isPrevious = false,
  ) => (
    <div
      key={slide.id}
      className={className}
      aria-hidden={isPrevious || undefined}
    >
      <p className="eyebrow">
        {new Date(slide.createdAt).toLocaleDateString('en-GB', {
          dateStyle: 'long',
          timeZone: 'Africa/Addis_Ababa',
        })}
      </p>
      <h2>{slide.photoTitle}</h2>
      {slide.photoDescription && (
        <p className="blog-slider-description">{slide.photoDescription}</p>
      )}
    </div>
  );

  return (
    <section className="blog-slider panel" aria-label="Featured photos" aria-roledescription="carousel">
      <article className="blog-slider-slide" aria-live="polite">
        <div className="blog-slider-photo-frame">
          {previousSlide &&
            renderPhoto(
              previousSlide,
              incomingLoaded ? 'blog-slider-photo is-outgoing' : 'blog-slider-photo',
              undefined,
              true,
            )}
          {renderPhoto(
            activeSlide,
            previousIndex === null
              ? 'blog-slider-photo'
              : incomingLoaded
                ? 'blog-slider-photo is-incoming is-loaded'
                : 'blog-slider-photo is-incoming',
            previousIndex === null ? undefined : finishTransition,
          )}
        </div>
        <div className="blog-slider-copy-stack">
          {previousSlide &&
            renderCopy(
              previousSlide,
              incomingLoaded ? 'blog-slider-copy is-outgoing' : 'blog-slider-copy',
              true,
            )}
          {renderCopy(
            activeSlide,
            previousIndex === null
              ? 'blog-slider-copy'
              : incomingLoaded
                ? 'blog-slider-copy is-incoming is-loaded'
                : 'blog-slider-copy is-incoming',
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
