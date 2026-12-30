import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-sans transition-all duration-200 focus-visible:outline-none focus-visible:shadow-glow disabled:pointer-events-none disabled:bg-none disabled:bg-[#E3E3E3] disabled:border-transparent disabled:text-brand-muted [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Primary CTA: button gradient, 7px radius
        default: "bg-gradient-accent text-white text-base font-semibold hover:shadow-glow",
        destructive: "bg-brand-error text-white text-sm font-semibold hover:shadow-glow",
        // Secondary: white with green outline
        outline: "border border-brand-outline bg-white text-brand-primary text-base font-semibold hover:bg-brand-surface",
        secondary: "bg-brand-surface text-brand-primary text-sm font-medium hover:bg-brand-surface",
        ghost: "text-brand-text text-sm hover:bg-brand-surface hover:text-brand-primary",
        link: "text-brand-primary text-sm underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 px-8 py-3.5",
        sm: "h-12 px-5 py-2",
        lg: "h-14 px-10 py-4",
        icon: "h-12 w-12 border border-brand-primary bg-transparent bg-none text-brand-primary hover:bg-brand-surface",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
