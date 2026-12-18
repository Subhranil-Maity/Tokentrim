import { cn } from "@/lib/utils";

interface CurrencyDisplayProps {
  amount: number;
  decimals?: number;
  className?: string;
  suffix?: string;
}

export function formatUsd(amount: number, decimals?: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const resolvedDecimals =
    decimals !== undefined ? decimals : safe >= 100 || safe === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: resolvedDecimals,
    maximumFractionDigits: resolvedDecimals,
  }).format(safe);
}

export function CurrencyDisplay({
  amount,
  decimals,
  className,
  suffix,
}: CurrencyDisplayProps) {
  return (
    <span className={cn("tabular-nums", className)}>
      {formatUsd(amount, decimals)}
      {suffix && (
        <span className="text-[0.75em] font-normal text-muted-foreground">
          {suffix}
        </span>
      )}
    </span>
  );
}
