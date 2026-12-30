"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";

interface GalleryGridItem {
  id: string;
  title: string;
  subtitle?: string;
}

export function GalleryGrid({ items }: { items: GalleryGridItem[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const closeModal = useCallback(() => setActiveIndex(null), []);
  const showPrev = useCallback(() => {
    setActiveIndex((idx) =>
      idx === null ? null : (idx - 1 + items.length) % items.length
    );
  }, [items.length]);
  const showNext = useCallback(() => {
    setActiveIndex((idx) =>
      idx === null ? null : (idx + 1) % items.length
    );
  }, [items.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft" && items.length > 1) showPrev();
      if (e.key === "ArrowRight" && items.length > 1) showNext();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, items.length, closeModal, showPrev, showNext]);

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, index) => (
          <div
            key={item.id}
            className="group overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] shadow-sm transition hover:border-sky-500/60 dark:hover:border-[#00BFFF]/50"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View full photo: ${item.title}`}
              className="relative block h-56 w-full bg-slate-100 dark:bg-[#06122D] overflow-hidden cursor-pointer"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/gallery/${item.id}`}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 rounded-lg border border-sky-400/60 bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-white">
                  <Maximize2 className="h-3.5 w-3.5 text-[#00BFFF]" />
                  View Full Photo
                </span>
              </span>
            </button>

            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
                  {item.title}
                </p>
                {item.subtitle && (
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400 truncate">
                    {item.subtitle}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-600 dark:text-[#00BFFF] hover:bg-sky-500/20 transition-colors"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Full Photo
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* In-Page Bordered Lightbox Modal */}
      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border-2 border-sky-500/70 dark:border-[#00BFFF]/70 bg-white dark:bg-[#0B1736] shadow-[0_0_50px_-12px_rgba(0,191,255,0.45)]"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-[#1E3355] px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 truncate">
                  {activeItem.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {activeItem.subtitle
                    ? `${activeItem.subtitle} • `
                    : ""}
                  Photo {activeIndex + 1} of {items.length}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close photo viewer"
                className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-red-500/50 hover:text-red-500 transition-colors"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            </div>

            {/* Full Image Frame */}
            <div className="relative flex items-center justify-center bg-slate-950 p-2 sm:p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/gallery/${activeItem.id}`}
                alt={activeItem.title}
                className="max-h-[75vh] w-auto max-w-full rounded-xl border border-sky-500/30 object-contain"
              />

              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrev}
                    aria-label="Previous photo"
                    className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 rounded-full border border-white/25 bg-slate-950/75 p-2 text-white hover:border-[#00BFFF] hover:text-[#00BFFF] transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={showNext}
                    aria-label="Next photo"
                    className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 rounded-full border border-white/25 bg-slate-950/75 p-2 text-white hover:border-[#00BFFF] hover:text-[#00BFFF] transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
