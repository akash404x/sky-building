"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);

  // Stop the bar as soon as the route finishes updating
  useEffect(() => {
    setLoading(false);
  }, [pathname, searchParams]);

  // Listen for clicks on internal links to start the bar immediately
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        // Skip API/file routes that trigger downloads instead of SPA navigations
        if (nextUrl.pathname.startsWith("/api/")) return;
        if (
          nextUrl.pathname === window.location.pathname &&
          nextUrl.search === window.location.search
        ) {
          return;
        }
        setLoading(true);
      } catch {
        // ignore malformed href
      }
    }

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, []);

  if (!loading) return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="fixed top-0 inset-x-0 z-[100] h-1 overflow-hidden bg-sky-500/20"
    >
      <div className="h-full w-1/3 animate-[navProgress_1s_ease-in-out_infinite] rounded-r-full bg-gradient-to-r from-sky-500 via-[#00E5FF] to-sky-500" />
    </div>
  );
}
