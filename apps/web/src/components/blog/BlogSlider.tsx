'use client';

import { useCallback, useState } from 'react';
import type { SliderPhoto } from '@app/types';

export function BlogSlider({ slides }: { slides: SliderPhoto[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  const goTo = useCallback((index: number) => {
    setActiveIndex((index + slides.length) % slides.length);
  }, [slides.length]);

  if (slides.length === 0) return null;

  const activeSlide = slides[activeIndex];
  const renderPhoto = (slide: SliderPhoto) => (
    <img
      key={slide.id}
      className="blog-slider-photo"
      src={slide.photoUrl}
      alt={slide.photoTitle}
      data-fit-mode={slide.fitMode}
      data-rotation={slide.rotation}
      style={{
        objectFit: slide.fitMode === 'fill' ? 'cover' : 'contain',
        objectPosition: `${slide.fitMode === 'fit' ? 100 : slide.cropX}% ${slide.cropY}%`,
      }}
    />
  );
  const renderCopy = (slide: SliderPhoto) => (
    <div key={slide.id} className="blog-slider-copy">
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
          {renderPhoto(activeSlide)}
        </div>
        <div className="blog-slider-copy-stack">
          {renderCopy(activeSlide)}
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
      </div>
    </section>
  );
}
