import * as React from "react";
import { cn } from "@/lib/utils";

export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  active?: boolean;
  onClick?: (e: React.MouseEvent<HTMLSpanElement>) => void;
}

const Tag = React.forwardRef<HTMLSpanElement, TagProps>(
  ({ className, active = false, onClick, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        onClick={onClick}
        className={cn(
          "tag-chip",
          active && "tag-chip-active",
          !onClick && "cursor-default hover:bg-cream-100 hover:border-warm-brown-200",
          className
        )}
        {...props}
      >
        {children}
      </span>
    );
  }
);
Tag.displayName = "Tag";

export { Tag };
