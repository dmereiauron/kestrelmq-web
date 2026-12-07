"use client";

import * as React from "react";
import { Loader2, Save, Send } from "lucide-react";
import { toast } from "sonner";
import type { AlertSettings } from "@kestrelmq/api-client";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import { Switch } from "@kestrelmq/ui/components/ui/switch";
import { isCloudMode } from "@/config/deployment";
import { useAlertSettings } from "@/lib/queries/alerts";

type Alerts = ReturnType<typeof useAlertSettings>;

export function AlertsCard({ canManage }: { canManage: boolean }) {
  const alerts = useAlertSettings(canManage);
  const { query } = alerts;

  return (
    <section className="flex flex-col overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]">
      <div className="flex flex-col gap-0.5 border-b border-[#242429] px-5 py-4">
        <h3 className="font-sans text-[14px] font-semibold text-text-primary">
          Alerts &amp; Notifications
        </h3>
        <p className="font-sans text-xs text-text-muted">
          Get notified in Slack, Discord, Telegram or your own endpoint
        </p>
      </div>

      {/* Cloud MEMBERs map to VIEWER (`!canManage`), with the API's 403 as defense in depth. */}
      {!canManage || query.problemError?.problem.status === 403 ? (
        <p className="p-5 font-sans text-xs text-text-muted">
          Only workspace owners and admins can view or change alert settings.
        </p>
      ) : query.data === null ? (
        <p className="p-5 font-sans text-xs text-text-muted">
          Alert settings are not available on this server version. They will become available after the Cloud backend is updated.
        </p>
      ) : query.problemError ? (
        <div className="p-5">
          <ProblemDetailsBanner
            problem={query.problemError.problem}
            description={query.problemError.problem.detail}
          />
        </div>
      ) : query.data ? (
        <AlertsForm
          key={alerts.workspaceId}
          saved={query.data}
          alerts={alerts}
        />
      ) : (
        <div className="flex justify-center p-5">
          <Loader2 className="size-4 animate-spin text-text-muted" />
        </div>
      )}
    </section>
  );
}

function AlertsForm({
  saved,
  alerts: { save, test },
}: {
  saved: AlertSettings;
  alerts: Alerts;
}) {
  const [url, setUrl] = React.useState(saved.alertWebhookUrl ?? "");
  const [dlq, setDlq] = React.useState(saved.dlqAlertsEnabled);
  const [quota, setQuota] = React.useState(saved.quotaAlertsEnabled ?? true);
  const trimmed = url.trim();
  const isUrlUnsaved = trimmed !== (saved.alertWebhookUrl ?? "");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    save.mutate(
      {
        alertWebhookUrl: trimmed || null,
        dlqAlertsEnabled: dlq,
        ...(isCloudMode ? { quotaAlertsEnabled: quota } : {}),
      },
      {
        onSuccess: (updated) => {
          setUrl(updated.alertWebhookUrl ?? "");
          toast.success("Alert settings saved");
        },
      }
    );
  }

  function handleTest() {
    test.mutate(undefined, {
      onSuccess: () =>
        toast.success("Test alert queued", {
          description: "It should arrive at your destination within seconds.",
        }),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="alert-webhook-url"
            className="font-sans text-[11.5px] font-medium text-text-secondary"
          >
            Webhook URL
          </label>
          <input
            id="alert-webhook-url"
            type="url"
            maxLength={2048}
            autoComplete="off"
            spellCheck={false}
            placeholder="https://hooks.slack.com/services/…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
          />
          <span className="font-mono text-[10px] text-text-muted">
            Slack, Discord, Telegram (…/sendMessage?chat_id=…) or any URL
            (signed JSON). Leave empty to turn alerts off.
          </span>
        </div>

        <ToggleRow
          label="Dead-letter alerts"
          description="A delivery fails permanently. At most one per event name every 5 minutes."
          checked={dlq}
          onCheckedChange={setDlq}
        />
        {isCloudMode && (
          <ToggleRow
            label="Quota alerts"
            description="Monthly usage reaches 80% and 100% of your plan."
            checked={quota}
            onCheckedChange={setQuota}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#242429] bg-[#18181B] px-5 py-3.5">
        <button
          type="button"
          onClick={handleTest}
          disabled={!saved.alertWebhookUrl || isUrlUnsaved || test.isPending}
          title={
            !saved.alertWebhookUrl || isUrlUnsaved
              ? "Save a webhook URL first"
              : undefined
          }
          className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-[#242429] px-4 font-sans text-[12.5px] font-medium text-text-primary transition-colors hover:border-[#3F3F46] disabled:opacity-50"
        >
          {test.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Send className="size-3.5" />
          )}
          <span>Send Test Alert</span>
        </button>
        <button
          type="submit"
          disabled={save.isPending}
          className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover disabled:opacity-50"
        >
          {save.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Save className="size-3.5" />
          )}
          <span>Save Alerts</span>
        </button>
      </div>
    </form>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex flex-col gap-0.5">
        <span className="font-sans text-[12.5px] font-medium text-text-primary">
          {label}
        </span>
        <span className="font-sans text-[11px] text-text-muted">
          {description}
        </span>
      </div>
      <Switch
        aria-label={label}
        checked={checked}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}
