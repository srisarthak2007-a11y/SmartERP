import { cn } from "@/lib/utils";

export function Card({ className, children }) {
  return (
    <div className={cn("rounded-lg border border-border bg-card shadow-sm", className)}>
      {children}
    </div>
  );
}

export function CardHeader({ className, children }) {
  return <div className={cn("border-b border-border px-5 py-3", className)}>{children}</div>;
}

export function CardTitle({ className, children }) {
  return <h2 className={cn("text-base font-semibold", className)}>{children}</h2>;
}

export function CardContent({ className, children }) {
  return <div className={cn("px-5 py-4", className)}>{children}</div>;
}
