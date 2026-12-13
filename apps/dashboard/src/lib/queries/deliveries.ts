"use client";

import { replayFailedDeliveries } from "@kestrelmq/api-client";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { AnalyticsWindow, SendEventInput } from "@kestrelmq/api-client";
import { kestrelKeys, type DeliveryListFilters } from "./keys";
import { useKestrelMutation, useKestrelQuery } from "./problem";
import { useKestrelScope, type KestrelScope } from "./use-kestrel-scope";

/** Background poll so PENDING → RETRYING → DELIVERED/FAILED updates live. */
export const DELIVERY_POLL_INTERVAL_MS = 4000;

const polling = {
  refetchInterval: DELIVERY_POLL_INTERVAL_MS,
  refetchIntervalInBackground: false,
} as const;

export const deliveriesListOptions = (
  s: KestrelScope,
  filters: DeliveryListFilters
) =>
  queryOptions({
    queryKey: kestrelKeys.deliveries.list(s.workspaceId, s.isDemo, filters),
    queryFn: () =>
      s.kestrel.deliveries.list({
        ...(filters.q !== undefined ? { q: filters.q } : {}),
        limit: filters.limit,
        cursor: filters.cursor,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.eventName ? { eventName: filters.eventName } : {}),
        ...(filters.integrationId
          ? { integrationId: filters.integrationId }
          : {}),
      }),
    enabled: s.enabled,
    placeholderData: filters.q !== undefined ? undefined : keepPreviousData,
    ...polling,
  });

export const analyticsSummaryOptions = (
  s: KestrelScope,
  window: AnalyticsWindow
) =>
  queryOptions({
    queryKey: kestrelKeys.analytics.summary(s.workspaceId, s.isDemo, window),
    queryFn: () => s.kestrel.analytics.summary(window),
    enabled: s.enabled,
    placeholderData: keepPreviousData,
    ...polling,
  });

export const deliveryDetailOptions = (
  s: KestrelScope,
  deliveryId: string | null,
  open: boolean
) =>
  queryOptions({
    queryKey: kestrelKeys.deliveries.detail(s.workspaceId, s.isDemo, deliveryId),
    queryFn: () => s.kestrel.deliveries.get(deliveryId!),
    enabled: s.enabled && open && Boolean(deliveryId),
    ...polling,
  });

export function useDeliveriesList(filters: DeliveryListFilters) {
  return useKestrelQuery(
    deliveriesListOptions(useKestrelScope(), filters),
    "/v1/deliveries"
  );
}

export function useAnalyticsSummary(window: AnalyticsWindow) {
  return useKestrelQuery(
    analyticsSummaryOptions(useKestrelScope(), window),
    "/v1/analytics/summary"
  );
}

export function useDeliveryDetail(deliveryId: string | null, open: boolean) {
  return useKestrelQuery(
    deliveryDetailOptions(useKestrelScope(), deliveryId, open),
    `/v1/deliveries/${deliveryId}`
  );
}

/** Narrow invalidation: deliveries (lists + details) and analytics summaries. */
function useDeliveryInvalidations() {
  const { workspaceId, isDemo } = useKestrelScope();
  return [
    kestrelKeys.deliveries.all(workspaceId, isDemo),
    kestrelKeys.analytics.all(workspaceId, isDemo),
  ] as const;
}

export function useReplayDelivery() {
  const { kestrel } = useKestrelScope();
  return useKestrelMutation({
    mutationFn: (id: string) => kestrel.deliveries.replay(id),
    instance: (id) => `/v1/deliveries/${id}/replay`,
    invalidates: useDeliveryInvalidations(),
  });
}

export function useCancelDelivery() {
  const { kestrel } = useKestrelScope();
  return useKestrelMutation({
    mutationFn: (id: string) => kestrel.deliveries.cancel(id),
    instance: (id) => `/v1/deliveries/${id}/cancel`,
    invalidates: useDeliveryInvalidations(),
  });
}

export function useSendTestEvent() {
  const { kestrel } = useKestrelScope();
  return useKestrelMutation({
    mutationFn: (input: SendEventInput) => kestrel.events.send(input),
    instance: "/v1/events",
    invalidates: useDeliveryInvalidations(),
  });
}

export function useReplayFailed() {
  return useKestrelMutation({
    mutationFn: replayFailedDeliveries,
    instance: "/v1/deliveries/replay-failed",
    invalidates: useDeliveryInvalidations(),
  });
}
