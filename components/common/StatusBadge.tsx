import { cn } from "cn";

import { getAccentStyles } from "@/lib/accent";
import type { AccentTone } from "@/types/navigation";

interface StatusBadgeProps {
  label: string;
  tone?: AccentTone;
  withDot?: boolean;
  className?: string;
}

export function StatusBadge({
  label,
  tone = "indigo",
  withDot = true,
  className,
}: StatusBadgeProps) {
  const styles = getAccentStyles(tone);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        styles.badge,
        className
      )}
    >
      {withDot && (
        <span className={cn("size-1.5 rounded-full", styles.dot)} />
      )}
      {label}
    </span>
  );
}
