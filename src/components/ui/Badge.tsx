import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "paid"
  | "free"
  | "upcoming"
  | "ongoing"
  | "ended"
  | "full";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  paid: "bg-burnt-sienna-100 text-burnt-sienna-700 border-burnt-sienna-200",
  free: "bg-forest-green-100 text-forest-green-700 border-forest-green-200",
  upcoming: "bg-blue-100 text-blue-700 border-blue-200",
  ongoing: "bg-forest-green-100 text-forest-green-700 border-forest-green-200",
  ended: "bg-gray-100 text-gray-600 border-gray-200",
  full: "bg-burnt-sienna-100 text-burnt-sienna-700 border-burnt-sienna-200",
};

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "free", ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
          "transition-colors duration-200",
          variantClasses[variant],
          className
        )}
        {...props}
      />
    );
  }
);
Badge.displayName = "Badge";

export { Badge };
