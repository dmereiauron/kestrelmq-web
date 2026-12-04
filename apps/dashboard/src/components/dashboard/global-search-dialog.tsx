"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { DeliveryListItem } from "@kestrelmq/api-client";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@kestrelmq/ui/components/ui/dialog";
import { useKestrelScope, type KestrelScope } from "@/lib/queries/use-kestrel-scope";
import { deliveriesListOptions } from "@/lib/queries/deliveries";
import { useKestrelQuery } from "@/lib/queries/problem";
import { deliveryUrl } from "@/lib/delivery-url";

export function GlobalSearchDialog() {
  const scope = useKestrelScope();
  return <SearchSession key={`${scope.workspaceId}:${scope.isDemo}`} scope={scope} />;
}

function SearchSession({ scope }: { scope: KestrelScope }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const show = () => setOpen(true);
    const shortcut = (event: KeyboardEvent) => {
      if (!event.isComposing && !event.defaultPrevented && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    };
    window.addEventListener("kmq:open-search", show);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("kmq:open-search", show);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {open && <SearchInput scope={scope} close={() => setOpen(false)} />}
    </Dialog>
  );
}

function SearchInput({ scope, close }: { scope: KestrelScope; close: () => void }) {
  const [input, setInput] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const term = input.trim();
  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(term), 250);
    return () => window.clearTimeout(timer);
  }, [term]);
  return (
    <DialogContent initialFocus={inputRef} className="sm:max-w-xl border border-[#242429] bg-[#101012] text-text-primary">
      <DialogTitle>Search deliveries</DialogTitle>
      <DialogDescription>Find an event name, status, correlation ID, or exact payload key.</DialogDescription>
      <label htmlFor="delivery-search" className="sr-only">Search deliveries</label>
      <input ref={inputRef} id="delivery-search" value={input} maxLength={255} autoComplete="off"
        onChange={(event) => setInput(event.target.value)}
        className="w-full rounded-lg border border-[#3F3F46] bg-[#18181B] px-3 py-2 text-sm outline-none focus:border-accent-primary" />
      {!scope.enabled ? <p role="status">Choose a workspace to search.</p> :
        !term ? <p role="status">Enter a search term to find deliveries.</p> :
          term !== debounced ? <p role="status">Waiting for input…</p> :
            <SearchResults key={term} scope={scope} term={term} close={close} />}
    </DialogContent>
  );
}

function SearchResults({ scope, term, close }: { scope: KestrelScope; term: string; close: () => void }) {
  const router = useRouter();
  const [selected, setSelected] = React.useState(0);
  const resultRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const [cursor, setCursor] = React.useState<string>();
  const [previous, setPrevious] = React.useState<readonly DeliveryListItem[]>([]);
  const query = useKestrelQuery({
    ...deliveriesListOptions(scope, { q: term, limit: 20, cursor }),
    refetchInterval: false,
  }, "/v1/deliveries");
  const problem = query.problemError;
  const results = [...previous, ...(query.data?.data ?? [])];
  function choose(id: string) {
    close();
    router.push(deliveryUrl(new URLSearchParams(), id));
  }
  React.useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented || problem || !results.length) return;
      if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
        event.preventDefault();
        const item = results[selected];
        if (item) choose(item.id);
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = (selected + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
        setSelected(next);
        resultRefs.current[next]?.focus();
      }
    };
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });
  return (
    <div className="flex min-h-16 flex-col gap-2">
      <p role="status" aria-live="polite" className="text-xs text-text-muted">
        {query.isFetching ? "Loading deliveries…" : results.length ? `${results.length} results` : query.isError ? "Search failed" : "No deliveries found"}
      </p>
      {problem ? <>
        <ProblemDetailsBanner problem={problem.problem} headers={problem.headers} />
        <button type="button" onClick={() => void query.refetch()}>Retry search</button>
      </> : <div className="max-h-80 overflow-y-auto" aria-label="Delivery search results">
        {results.map((item, index) => (
          <button type="button" key={item.id} ref={(el) => { resultRefs.current[index] = el; }}
            onFocus={() => setSelected(index)} onClick={() => choose(item.id)}
            className={`flex w-full flex-col gap-1 rounded-lg p-3 text-left text-sm focus:outline-2 focus:outline-accent-primary ${selected === index ? "bg-[#242429]" : "hover:bg-[#18181B]"}`}>
            <span>{item.event.eventName} · {item.status}</span>
            <span className="font-mono text-xs text-text-muted">{item.id}</span>
            <time dateTime={item.createdAt} className="text-xs text-text-muted">{new Date(item.createdAt).toLocaleString()}</time>
          </button>
        ))}
      </div>}
      {query.data?.hasMore && query.data.nextCursor && !problem && <button type="button" disabled={query.isFetching} onClick={() => { setPrevious(results); setCursor(query.data?.nextCursor ?? undefined); }}>Load more</button>}
    </div>
  );
}
