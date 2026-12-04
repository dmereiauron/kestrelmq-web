export function deliveryIdFromParams(params: URLSearchParams): string | null {
  const ids = params.getAll("deliveryId");
  return ids.length === 1 && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ids[0]) ? ids[0] : null;
}

export function deliveryUrl(params: URLSearchParams, id: string | null): string {
  const next = new URLSearchParams(params);
  next.delete("deliveryId");
  if (id) next.set("deliveryId", id);
  const query = next.toString();
  return `/dashboard/deliveries${query ? `?${query}` : ""}`;
}
