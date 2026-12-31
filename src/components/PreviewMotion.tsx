"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Les illustrations restent complètes sans JS et en mouvement réduit.
 * Chaque animation démarre une fois à l'entrée dans le champ visible.
 * Le bouton ne déclenche aucune action métier. */
export default function PreviewMotion({
  children,
  className = "",
  replay = false,
}: {
  children: ReactNode;
  className?: string;
  replay?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(0);

  useEffect(() => {
    const element = root.current;
    if (!element || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setPlay((previous) => Math.max(1, previous));
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={root} className={`preview-motion ${className}`}>
      <div key={play} data-preview-playing={play > 0 ? "" : undefined}>
        {children}
      </div>
      {replay && (
        <button
          type="button"
          className="preview-motion-replay mx-auto mt-3 min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-brand hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          onClick={() => setPlay((previous) => previous + 1)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4"><path d="M3 11a9 9 0 1 1 3 6.7M3 11V4m0 7h7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Rejouer l’aperçu
        </button>
      )}
    </div>
  );
}
