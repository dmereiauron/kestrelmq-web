import * as React from "react";
import defaultMdxComponents from "fumadocs-ui/mdx";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import { Step, Steps } from "fumadocs-ui/components/steps";
import { Accordion, Accordions } from "fumadocs-ui/components/accordion";
import {
  AlertOctagon,
  Bot,
  CheckCircle2,
  Info,
  TriangleAlert,
} from "lucide-react";
import { KestrelPre } from "@/components/docs/docs-codeblock";
import { cn } from "@kestrelmq/ui/lib/utils";

type MDXComponentsMap = Record<string, React.ComponentType<never> | unknown>;

interface KestrelCalloutProps {
  title?: React.ReactNode;
  type?: "info" | "warn" | "warning" | "error" | "success" | "mcp";
  children?: React.ReactNode;
  className?: string;
}

function KestrelCallout({
  title,
  type = "info",
  children,
  className,
}: KestrelCalloutProps) {
  const variant = type === "warning" ? "warn" : type;

  const styles = {
    warn: {
      border: "border-[#F59E0B]/25",
      titleColor: "text-accent-primary",
      icon: <TriangleAlert className="mt-0.5 size-4 shrink-0 text-accent-primary" />,
    },
    mcp: {
      border: "border-[#38BDF8]/35",
      titleColor: "text-accent-agent",
      icon: <Bot className="mt-0.5 size-4 shrink-0 text-accent-agent" />,
    },
    info: {
      border: "border-[#38BDF8]/30",
      titleColor: "text-accent-agent",
      icon: <Info className="mt-0.5 size-4 shrink-0 text-accent-agent" />,
    },
    success: {
      border: "border-[#10B981]/30",
      titleColor: "text-state-success",
      icon: <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-state-success" />,
    },
    error: {
      border: "border-[#F43F5E]/30",
      titleColor: "text-state-error",
      icon: <AlertOctagon className="mt-0.5 size-4 shrink-0 text-state-error" />,
    },
  }[variant];

  return (
    <div
      className={cn(
        "not-prose my-5 flex items-start gap-3 rounded-[10px] border bg-bg-card p-3.5 sm:p-4",
        styles.border,
        className
      )}
    >
      {styles.icon}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && (
          <p className={cn("font-sans text-[13.5px] font-semibold", styles.titleColor)}>
            {title}
          </p>
        )}
        <div className="font-sans text-[13px] leading-[1.65] text-text-secondary [&_code]:rounded-[4px] [&_code]:border [&_code]:border-border [&_code]:bg-bg-hover [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11.5px] [&_code]:text-text-primary [&_p]:m-0">
          {children}
        </div>
      </div>
    </div>
  );
}

function CodeGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "my-4 grid grid-cols-1 gap-4 xl:grid-cols-2 [&_figure.shiki]:my-0",
        className
      )}
    >
      {children}
    </div>
  );
}

export function getMDXComponents(components?: MDXComponentsMap) {
  return {
    ...defaultMdxComponents,
    pre: KestrelPre,
    Callout: KestrelCallout,
    CodeGrid,
    Tab,
    Tabs,
    Step,
    Steps,
    Accordion,
    Accordions,
    ...components,
  };
}
