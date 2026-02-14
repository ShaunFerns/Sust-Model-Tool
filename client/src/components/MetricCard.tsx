import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  trend?: number; // Positive = good, Negative = bad. But we need context (is higher cost good? no).
  trendLabel?: string;
  icon?: React.ReactNode;
  className?: string;
  formatter?: (val: number) => string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtext,
  trend,
  trendLabel,
  icon,
  className,
}) => {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {icon && <div className="text-muted-foreground opacity-70">{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        {(subtext || trend !== undefined) && (
          <div className="flex items-center text-xs text-muted-foreground mt-1">
            {trend !== undefined && (
              <span className={cn(
                "flex items-center font-medium mr-2",
                trend > 0 ? "text-emerald-600 dark:text-emerald-400" : 
                trend < 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"
              )}>
                {trend > 0 ? <ArrowUp className="w-3 h-3 mr-1" /> : 
                 trend < 0 ? <ArrowDown className="w-3 h-3 mr-1" /> : 
                 <Minus className="w-3 h-3 mr-1" />}
                {Math.abs(trend)}%
              </span>
            )}
            {trendLabel && <span className="mr-2">{trendLabel}</span>}
            {subtext && <span>{subtext}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
