import Link from "next/link";

interface LogoProps {
  href?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

export function Logo({ href = "/", showTagline = false, size = "md" }: LogoProps) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 42 : 34;

  const content = (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="14" className="fill-[#020617] dark:fill-[#0B1736]" />
        <rect x="2" y="2" width="60" height="60" rx="12" stroke="#00BFFF" strokeOpacity="0.45" strokeWidth="2" />
        <path
          d="M18 46V22L32 14L46 22V46H18Z"
          stroke="#00BFFF"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M26 46V32H38V46" stroke="#00E5FF" strokeWidth="2.2" strokeLinejoin="round" />
        <line x1="25" y1="26" x2="29" y2="26" stroke="#F8FAFC" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="35" y1="26" x2="39" y2="26" stroke="#F8FAFC" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-semibold tracking-tight text-slate-900 dark:text-slate-50 ${
            size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg"
          }`}
        >
          Sky <span className="text-sky-600 dark:text-[#00BFFF]">Building</span>
        </span>
        {showTagline && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Smart Living. Smarter Management.
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="focus:outline-none">
        {content}
      </Link>
    );
  }
  return content;
}
