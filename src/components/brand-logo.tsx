import { cn } from "@/lib/cn";

/**
 * Official BridgeLabz logo (provided artwork).
 * AVIF is served first (21 KB original); the cropped PNG is the fallback
 * for browsers without AVIF support.
 */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <picture className={cn("inline-flex shrink-0", className)}>
      <source srcSet="/bridgelabz-logo.avif" type="image/avif" />
      <img
        src="/bridgelabz-logo.png"
        alt="BridgeLabz logo"
        className="h-full w-full object-contain"
        draggable={false}
      />
    </picture>
  );
}
