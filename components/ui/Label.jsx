import { cn } from "@/lib/utils";

export default function Label({ className, children, ...props }) {
  return (
    <label
      className={cn("mb-1 block text-sm font-medium text-foreground", className)}
      {...props}
    >
      {children}
    </label>
  );
}
