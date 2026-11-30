"use client";

import * as React from "react";
import {
  AnchorProvider,
  ScrollProvider,
  TOCItem,
  useActiveAnchor,
  type TOCItemType,
} from "fumadocs-core/toc";
import {
  ArrowUp,
  ChevronDown,
  CircleAlert,
  List,
} from "lucide-react";

import { siteConfig } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function extractPlainTitle(title: React.ReactNode): string {
  if (typeof title === "string" || typeof title === "number") {
    return String(title).replace(/^\d+\.\s*/, "");
  }
  if (Array.isArray(title)) {
    return title.map(extractPlainTitle).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(title)) {
    return extractPlainTitle(title.props.children);
  }
  return "";
}

export function DocsTocProvider({
  toc,
  children,
}: {
  toc: TOCItemType[];
  children: React.ReactNode;
}) {
  return <AnchorProvider toc={toc}>{children}</AnchorProvider>;
}

export function DocsMobileTocBar({
  toc,
  accent = "amber",
}: {
  toc: TOCItemType[];
  accent?: "amber" | "cyan";
}) {
  const [open, setOpen] = React.useState(false);
  const activeAnchor = useActiveAnchor();

  if (toc.length === 0) return null;

  const activeItem =
    toc.find((item) => item.url === `#${activeAnchor}`) ?? toc[0];
  const activeLabel = activeItem ? extractPlainTitle(activeItem.title) : "";

  return (
    <div className="border-b border-border bg-bg-card xl:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center gap-[9px] px-5 py-3 text-left transition-colors hover:bg-bg-hover/60 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <List className="size-3.5 shrink-0 text-text-muted" />
        <span className="font-sans text-[12.5px] font-semibold text-text-primary">
          On This Page
        </span>
        <span className="min-w-0 flex-1 truncate text-right font-sans text-[11.5px] text-text-muted">
          {activeLabel}
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-text-muted transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="flex flex-col gap-0.5 border-t border-border bg-bg-base px-4 py-2.5">
          {toc.map((item) => {
            const isActive = `#${activeAnchor}` === item.url;
            return (
              <a
                key={item.url}
                href={item.url}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-[6px] py-1.5 pr-2 font-sans text-[12.5px] transition-colors",
                  item.depth >= 3 ? "pl-5" : "pl-2",
                  isActive
                    ? "bg-bg-elevated/70 font-medium text-text-primary"
                    : "text-text-secondary hover:bg-bg-hover hover:text-text-primary"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-[13px] w-[2px] shrink-0 rounded-[1px]",
                    isActive
                      ? accent === "cyan"
                        ? "bg-accent-agent"
                        : "bg-accent-primary"
                      : "bg-border"
                  )}
                />
                <span className="truncate">{item.title}</span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DocsDesktopToc({
  toc,
  filePath,
  accent = "amber",
}: {
  toc: TOCItemType[];
  filePath: string;
  accent?: "amber" | "cyan";
}) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const activeAnchor = useActiveAnchor();

  const handleScrollTop = React.useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <aside
      aria-label="Table of contents"
      className="hidden w-[248px] shrink-0 border-l border-border xl:block"
    >
      <div
        ref={scrollRef}
        className="sticky top-[56px] flex h-[calc(100dvh-56px)] flex-col gap-3.5 overflow-y-auto pt-9 pr-6 pb-6 pl-5"
      >
        <p className="font-sans text-[12px] font-semibold tracking-[0.025em] text-text-primary">
          On This Page
        </p>

        {toc.length > 0 && (
          <ScrollProvider containerRef={scrollRef}>
            <div className="flex flex-col gap-[2px]">
              {toc.map((item) => {
                const isActive = `#${activeAnchor}` === item.url;
                return (
                  <TOCItem
                    key={item.url}
                    href={item.url}
                    className={cn(
                      "flex items-center gap-[9px] rounded-[6px] py-1.5 pr-2 font-sans text-[12.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      item.depth >= 3 ? "pl-5" : "pl-2",
                      isActive
                        ? "text-text-primary"
                        : "text-text-secondary hover:bg-bg-hover/60 hover:text-text-primary"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-[13px] w-[2px] shrink-0 rounded-[1px] transition-colors",
                        isActive
                          ? accent === "cyan"
                            ? "bg-accent-agent"
                            : "bg-accent-primary"
                          : "bg-border"
                      )}
                    />
                    <span className="truncate">{item.title}</span>
                  </TOCItem>
                );
              })}
            </div>
          </ScrollProvider>
        )}

        <div className="h-px w-full bg-border" />

        <div className="flex flex-col gap-2.5">
          <a
            href={`${siteConfig.webRepoUrl}/edit/main/apps/web/content/docs/${filePath.replace(/^\/+/, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-[9px] font-sans text-[12.5px] text-text-secondary transition-colors hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[4px]"
          >
            <GitHubIcon className="size-[13px] shrink-0 text-text-muted" />
            <span>Edit on GitHub</span>
          </a>

          <a
            href={`${siteConfig.coreRepoUrl}/issues/new`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-[9px] font-sans text-[12.5px] text-text-secondary transition-colors hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[4px]"
          >
            <CircleAlert className="size-[13px] shrink-0 text-text-muted" />
            <span>Report an issue</span>
          </a>

          <button
            type="button"
            onClick={handleScrollTop}
            className="flex items-center gap-[9px] text-left font-sans text-[12.5px] text-text-secondary transition-colors hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[4px]"
          >
            <ArrowUp className="size-[13px] shrink-0 text-text-muted" />
            <span>Scroll to top</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
