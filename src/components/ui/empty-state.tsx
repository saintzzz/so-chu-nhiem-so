import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type EmptyStateAction = {
  label: string;
  href?: string;
  onClick?: () => void;
};

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  variant = "card",
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: EmptyStateAction;
  variant?: "card" | "inline";
  className?: string;
}) {
  const body = (
    <>
      <span
        className={cn(
          "flex items-center justify-center rounded-xl bg-primary/10 text-primary",
          variant === "card" ? "size-11" : "size-8"
        )}
        aria-hidden="true"
      >
        <Icon className={variant === "card" ? "size-5" : "size-4"} />
      </span>
      <span className="space-y-1">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        {description && (
          <span className="block text-xs text-muted-foreground">{description}</span>
        )}
      </span>
      {action && (
        action.href ? (
          <Button size="sm" variant="outline" render={<Link href={action.href} />}>
            {action.label}
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={action.onClick}>
            {action.label}
          </Button>
        )
      )}
    </>
  );

  if (variant === "inline") {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 py-8 text-center",
          className
        )}
      >
        {body}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center",
        className
      )}
    >
      {body}
    </div>
  );
}
