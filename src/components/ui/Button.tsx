import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-warm-brown text-white hover:bg-warm-brown-600 active:bg-warm-brown-700 focus:ring-warm-brown-400 shadow-warm-sm hover:shadow-warm-md disabled:hover:bg-warm-brown",
  secondary:
    "bg-white border border-warm-brown-300 text-warm-brown-700 hover:bg-cream-200 hover:border-warm-brown-400 focus:ring-warm-brown-300 disabled:hover:bg-white",
  ghost:
    "text-warm-brown-700 hover:bg-warm-brown-50 active:bg-warm-brown-100 focus:ring-warm-brown-300",
  danger:
    "bg-burnt-sienna text-white hover:bg-burnt-sienna-600 active:bg-burnt-sienna-700 focus:ring-burnt-sienna-400 disabled:hover:bg-burnt-sienna",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-sm gap-1.5",
  md: "px-5 py-2.5 text-sm gap-2",
  lg: "px-7 py-3.5 text-base gap-2.5",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          "inline-flex items-center justify-center font-medium rounded-lg",
          "focus:outline-none focus:ring-2 focus:ring-offset-2",
          "transition-all duration-200 ease-out",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
