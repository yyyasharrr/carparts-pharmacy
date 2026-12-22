"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Car, ChevronLeft, ChevronRight, Play } from "lucide-react";
import type { HomeDto } from "../lib/api";
import { useGarageSlug } from "../lib/garage";

type Slide = HomeDto["heroSlides"][number];

function SlideVisual({ slide }: { slide: Slide }) {
  if (slide.visual === "VIDEO" && slide.mediaUrl) {
    return (
      <video
        key={slide.mediaUrl}
        src={slide.mediaUrl}
        poster="/hero/car.webp"
        controls
        playsInline
        className="h-full w-full object-cover"
      />
    );
  }
  if (slide.visual === "IMAGE" && slide.mediaUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={slide.mediaUrl} alt={slide.imageAlt} className="h-full w-full object-cover" />;
  }
  const base = slide.visual === "CARTON_SCAN" ? "/hero/carton.webp" : "/hero/car.webp";
  const xray = slide.visual === "CARTON_SCAN" ? "/hero/carton-xray.webp" : "/hero/car-xray.webp";
  return (
    <div className="relative h-full w-full overflow-hidden bg-neutral-950">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={base} alt={slide.imageAlt} className="absolute inset-0 h-full w-full object-cover" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={xray} alt="" aria-hidden className="hero-xray absolute inset-0 h-full w-full object-cover mix-blend-screen" />
      <div className="hero-scanline pointer-events-none absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-emerald-400/35 to-transparent" />
      <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/20" />
    </div>
  );
}

export function Hero({
  slides,
  theme,
  vehicles,
}: {
  slides: Slide[];
  theme: HomeDto["theme"];
  vehicles: HomeDto["vehicles"];
}) {
  const garageSlug = useGarageSlug();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides.length, paused]);

  if (!slides.length) return null;
  const slide = slides[index % slides.length]!;
  const garage = vehicles.find((v) => v.slug === garageSlug);
  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + slides.length) % slides.length);

  return (
    <section
      className="relative overflow-hidden text-white"
      style={{
        background: `linear-gradient(120deg, ${theme.primary} 0%, ${theme.primary} 45%, ${theme.accent} 160%)`,
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="هیرو"
    >
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 h-80 w-80 rounded-full bg-black/15 blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-14">
        <div key={slide.id} className="fade-up min-w-0">
          {garage ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold ring-1 ring-white/30 backdrop-blur">
              <Car className="h-4 w-4" />
              خودروی شما: {garage.make} {garage.model}
              <span className="font-medium opacity-80">— قطعه‌های سازگار مشخص شده‌اند</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold ring-1 ring-white/30 backdrop-blur">
              <Car className="h-4 w-4" />
              قطعه سازگار با خودروی شما، بدون واسطه
            </span>
          )}
          <h1 className="mt-4 text-3xl font-black leading-[1.25] sm:text-4xl lg:text-[2.6rem]">{slide.title}</h1>
          <p className="mt-3 max-w-xl text-base leading-8 text-white/85 sm:text-lg">{slide.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={slide.buttonHref}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-extrabold shadow-lg transition hover:-translate-y-0.5"
              style={{ color: theme.button }}
            >
              {slide.buttonText || "مشاهده"}
              <ArrowLeft className="h-5 w-5" />
            </a>
            <a href="#garage" className="inline-flex items-center gap-2 rounded-full bg-black/20 px-5 py-3 font-bold ring-1 ring-white/40 backdrop-blur transition hover:bg-black/30">
              <Car className="h-5 w-5" />
              انتخاب خودروی من
            </a>
          </div>
          {slides.length > 1 ? (
            <div className="mt-8 flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => setIndex(i)}
                    aria-label={`اسلاید ${i + 1}`}
                    className={`h-2 rounded-full transition-all ${i === index % slides.length ? "w-7 bg-white" : "w-2 bg-white/40 hover:bg-white/70"}`}
                  />
                ))}
              </div>
              <span className="text-xs text-white/70">
                {(index % slides.length) + 1} / {slides.length}
              </span>
            </div>
          ) : null}
        </div>

        <div className="relative">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[1.75rem] shadow-2xl ring-1 ring-white/30 sm:aspect-[16/9]">
            <SlideVisual slide={slide} />
            {slide.visual === "VIDEO" && !slide.mediaUrl ? (
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-emerald-700 shadow-xl">
                  <Play className="h-7 w-7 fill-current" />
                </span>
              </span>
            ) : null}
          </div>
          {slides.length > 1 ? (
            <>
              <button
                onClick={() => go(-1)}
                aria-label="اسلاید قبلی"
                className="absolute -right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow-lg backdrop-blur hover:bg-white sm:-right-3"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                onClick={() => go(1)}
                aria-label="اسلاید بعدی"
                className="absolute -left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow-lg backdrop-blur hover:bg-white sm:-left-3"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
