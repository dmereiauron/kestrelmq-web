"use client";

import * as React from "react";
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { cn } from "@kestrelmq/ui/lib/utils";

export type KestrelPreProps = Omit<React.ComponentProps<"pre">, "ref"> & {
  title?: string;
  "data-language"?: string;
};

export function KestrelPre(props: KestrelPreProps) {
  const lang = props["data-language"];
  const resolvedTitle = props.title ?? lang ?? "code";
  const showLangBadge = Boolean(lang && props.title && props.title !== lang);

  return (
    <CodeBlock
      {...props}
      title={resolvedTitle}
      allowCopy
      className={cn("kestrel-codeblock my-4", props.className)}
      Actions={({ className, children }) => (
        <div className={cn("flex items-center gap-2", className)}>
          {showLangBadge && (
            <span className="font-mono text-[10px] text-text-muted lowercase">
              {lang}
            </span>
          )}
          <div className="[&_button]:size-6 [&_button]:rounded-[6px] [&_button]:border [&_button]:border-border [&_button]:bg-bg-card [&_button]:text-text-muted hover:[&_button]:bg-bg-hover hover:[&_button]:text-text-primary [&_svg]:size-3">
            {children}
          </div>
        </div>
      )}
    >
      <Pre>{props.children}</Pre>
    </CodeBlock>
  );
}
