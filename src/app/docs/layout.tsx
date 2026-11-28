import * as React from "react";
import { Suspense } from "react";
import { RootProvider } from "fumadocs-ui/provider/next";
import type * as PageTree from "fumadocs-core/page-tree";

import { source } from "@/lib/source";
import {
  DocsHeader,
  DocsSidebar,
  type DocsNavGroup,
  type DocsNavItem,
} from "@/components/docs/docs-shell";

function nodeText(name: React.ReactNode): string {
  if (typeof name === "string" || typeof name === "number") {
    return String(name);
  }
  return "";
}

function collectItems(nodes: PageTree.Node[]): DocsNavItem[] {
  const result: DocsNavItem[] = [];
  for (const node of nodes) {
    if (node.type === "page" && !node.external) {
      result.push({
        title: nodeText(node.name),
        url: node.url,
      });
    } else if (node.type === "folder") {
      if (node.index && !node.index.external) {
        result.push({
          title: nodeText(node.index.name),
          url: node.index.url,
        });
      }
      result.push(...collectItems(node.children));
    }
  }
  return result;
}

function buildDocsNavGroups(tree: PageTree.Root): DocsNavGroup[] {
  const rootPages: DocsNavItem[] = [];
  const groups: DocsNavGroup[] = [];

  for (const node of tree.children) {
    if (node.type === "page" && !node.external) {
      rootPages.push({
        title: nodeText(node.name),
        url: node.url,
      });
    } else if (node.type === "folder") {
      const title = nodeText(node.name);
      const items = collectItems(node.children);
      if (node.index && !node.index.external) {
        items.unshift({
          title: nodeText(node.index.name),
          url: node.index.url,
        });
      }
      groups.push({
        id: title.toLowerCase().replace(/\s+/g, "-"),
        title,
        defaultOpen: node.defaultOpen ?? true,
        isMcp:
          title.toLowerCase().includes("mcp") ||
          items.some((item) => item.url.startsWith("/docs/mcp")),
        items,
      });
    }
  }

  // Place root index ("Introduction") at the top of Getting Started, matching the design frame
  if (rootPages.length > 0) {
    const gettingStarted = groups.find((g) => g.id === "getting-started");
    if (gettingStarted) {
      const existingUrls = new Set(gettingStarted.items.map((i) => i.url));
      const uniqueRoots = rootPages.filter((p) => !existingUrls.has(p.url));
      gettingStarted.items = [...uniqueRoots, ...gettingStarted.items];
    } else {
      groups.unshift({
        id: "overview",
        title: "Getting Started",
        defaultOpen: true,
        items: rootPages,
      });
    }
  }

  return groups;
}

function DocsHeaderFallback() {
  return (
    <header className="sticky top-0 z-40 h-[56px] w-full border-b border-border bg-bg-base/90 backdrop-blur-md" />
  );
}

function DocsSidebarFallback() {
  return (
    <aside className="hidden w-[272px] shrink-0 border-r border-border lg:block" />
  );
}

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const navGroups = buildDocsNavGroups(source.pageTree);

  return (
    <RootProvider
      theme={{
        forcedTheme: "dark",
        defaultTheme: "dark",
        enableSystem: false,
        hotKey: false,
      }}
      search={{
        enabled: true,
        options: {
          api: "/api/search",
        },
      }}
    >
      <div className="flex min-h-dvh flex-col bg-bg-base text-text-primary">
        <Suspense fallback={<DocsHeaderFallback />}>
          <DocsHeader groups={navGroups} />
        </Suspense>

        <div className="mx-auto flex w-full max-w-[1440px] flex-1">
          <Suspense fallback={<DocsSidebarFallback />}>
            <DocsSidebar groups={navGroups} />
          </Suspense>

          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        </div>
      </div>
    </RootProvider>
  );
}
