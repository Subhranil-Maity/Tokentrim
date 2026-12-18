import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  amount: number;
  helper?: string;
  highlight?: "default" | "savings";
  suffix?: string;
}

export function MetricCard({
  label,
  amount,
  helper,
  highlight = "default",
  suffix,
}: MetricCardProps) {
  return (
    <Card className="border-border bg-card">
      <CardContent className="p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p
          className={cn(
            "mt-2 text-2xl font-semibold tracking-tight sm:text-3xl",
            highlight === "savings" ? "text-savings" : "text-foreground"
          )}
        >
          <CurrencyDisplay amount={amount} suffix={suffix} />
        </p>
        {helper && (
          <p className="mt-1.5 text-xs text-muted-foreground">{helper}</p>
        )}
      </CardContent>
    </Card>
  );
}
