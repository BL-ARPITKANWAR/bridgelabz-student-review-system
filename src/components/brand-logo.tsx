import { cn } from "@/lib/cn";

/**
 * Official BridgeLabz logo (provided artwork).
 * AVIF is served first (21 KB original); the cropped PNG is the fallback
 * for browsers without AVIF support. Sizing is controlled by the caller
 * via height classes, e.g. className="h-9 w-auto".
 */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <picture className="inline-flex shrink-0 items-center">
      <source srcSet="/bridgelabz-logo.avif" type="image/avif" />
      <img
        src="/bridgelabz-logo.png"
        alt="BridgeLabz logo"
        className={cn("block w-auto object-contain", className)}
        draggable={false}
      />
    </picture>
  );
}
