"use client";

import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Curved carousel. Native scroll snap does the scrolling; the arc is a CSS scroll-driven effect (.arc in
 * globals.css) that only runs without a reduced-motion preference. This script wires the buttons and markers,
 * and announces the slide once scrolling settles. Navigation is finite: the ends disable, and focus moves to
 * the other button when the one it was on turns off.
 */
export function ArcCarousel({
  label,
  prevLabel,
  nextLabel,
  markersLabel,
  slideLabels,
  markerLabels,
  start = 0,
  heading,
  children,
}: {
  label: string;
  prevLabel: string;
  nextLabel: string;
  markersLabel: string;
  /** Localised "2 of 5" per slide, used for each slide's name and for the status message. */
  slideLabels: string[];
  /** Localised marker names, such as "Go to HR policy manual". */
  markerLabels: string[];
  start?: number;
  heading?: ReactNode;
  children: ReactNode;
}) {
  const slides = Children.toArray(children);
  const last = slides.length - 1;
  const track = useRef<HTMLDivElement>(null);
  const prevButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const pending = useRef<number | null>(null);
  const live = useRef(start);
  const settledAt = useRef<number | null>(null);
  const [active, setActive] = useState(start);
  const [settled, setSettled] = useState(start);
  const [status, setStatus] = useState("");

  const nearest = useCallback(() => {
    const el = track.current;
    if (!el) return 0;
    const centre = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let distance = Infinity;
    Array.from(el.children).forEach((child, index) => {
      const slide = child as HTMLElement;
      const gap = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - centre);
      if (gap < distance) {
        distance = gap;
        best = index;
      }
    });
    return best;
  }, []);

  const goTo = useCallback((index: number, instant = false) => {
    const el = track.current;
    const slide = el?.children[index] as HTMLElement | undefined;
    if (!el || !slide) return;
    const left = slide.offsetLeft + slide.offsetWidth / 2 - el.clientWidth / 2;
    if (instant) {
      el.style.scrollBehavior = "auto";
      el.scrollLeft = left;
      el.style.scrollBehavior = "";
      return;
    }
    pending.current = index;
    live.current = index;
    setActive(index);
    el.scrollTo({ left });
  }, []);

  // Start position, silently: the status region stays empty until the visitor moves the carousel.
  useEffect(() => {
    goTo(start, true);
    settledAt.current = nearest();
    setSettled(settledAt.current);
    setActive(settledAt.current);
  }, [goTo, nearest, start]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const settle = () => {
      const index = nearest();
      pending.current = null;
      live.current = index;
      setActive(index);
      setSettled(index);
      if (settledAt.current !== index) {
        settledAt.current = index;
        setStatus(slideLabels[index] ?? "");
      }
    };

    const supportsScrollEnd = "onscrollend" in window;
    const onScroll = () => {
      if (!supportsScrollEnd) {
        clearTimeout(timer);
        timer = setTimeout(settle, 140);
      }
      // A button or marker already set the target; recomputing every frame during a smooth scroll stutters.
      if (pending.current !== null || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const index = nearest();
        if (index !== live.current) {
          live.current = index;
          setActive(index);
        }
      });
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    if (supportsScrollEnd) el.addEventListener("scrollend", settle);
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (supportsScrollEnd) el.removeEventListener("scrollend", settle);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [nearest, slideLabels]);

  // When an end button turns off under the keyboard, hand focus to the other one.
  useEffect(() => {
    if (settled === 0 && document.activeElement === prevButton.current) nextButton.current?.focus();
    if (settled === last && document.activeElement === nextButton.current) prevButton.current?.focus();
  }, [settled, last]);

  const step = (delta: number) => {
    const from = pending.current ?? nearest();
    const target = Math.min(last, Math.max(0, from + delta));
    if (target !== from) goTo(target);
  };

  const control =
    "inline-flex size-12 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-ink/25 text-ink transition-[background-color,color,border-color,transform] hover:border-ink hover:bg-ink hover:text-bg active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-ink";

  return (
    <section aria-roledescription="carousel" aria-label={label}>
      <div className="wrap flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">{heading}</div>
        <div className="flex gap-2">
          <button ref={prevButton} type="button" className={control} aria-label={prevLabel} disabled={settled === 0} onClick={() => step(-1)}>
            <ArrowLeft size={20} aria-hidden />
          </button>
          <button ref={nextButton} type="button" className={control} aria-label={nextLabel} disabled={settled === last} onClick={() => step(1)}>
            <ArrowRight size={20} aria-hidden />
          </button>
        </div>
      </div>

      <div ref={track} className="arc mt-6 touch-manipulation">
        {slides.map((slide, index) => (
          <div key={index} role="group" aria-roledescription="slide" aria-label={slideLabels[index]}>
            {slide}
          </div>
        ))}
      </div>

      <p role="status" aria-live="polite" className="sr-only">{status}</p>

      <div role="group" aria-label={markersLabel} className="flex justify-center gap-1">
        {slides.map((_, index) => (
          <button
            key={index}
            type="button"
            aria-label={markerLabels[index]}
            aria-current={active === index ? "true" : undefined}
            onClick={() => goTo(index)}
            className="group/marker inline-flex h-6 min-w-6 cursor-pointer touch-manipulation items-center justify-center rounded-full"
          >
            <span
              aria-hidden
              className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${active === index ? "w-7 bg-accent" : "w-2 bg-muted group-hover/marker:bg-ink"}`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
