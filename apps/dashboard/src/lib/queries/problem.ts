"use client";

import * as React from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  KestrelRestError,
  normalizeProblemError,
  type NormalizedProblemError,
} from "@kestrelmq/api-client";

/** Normalizes any thrown value into an RFC 9457 problem (stable per error). */
export function useProblemError(
  error: unknown,
  instance: string
): NormalizedProblemError | null {
  return React.useMemo(
    () => (error ? normalizeProblemError(error, instance) : null),
    [error, instance]
  );
}

/** `useQuery` that also returns the normalized RFC 9457 `problemError`. */
export function useKestrelQuery<
  TQueryFnData,
  TData = TQueryFnData,
  TKey extends QueryKey = QueryKey,
>(
  options: UseQueryOptions<TQueryFnData, Error, TData, TKey>,
  instance: string
) {
  const query = useQuery(options);
  const problemError = useProblemError(query.error, instance);
  return { ...query, problemError };
}

interface KestrelMutationConfig<TData, TVars> {
  mutationFn: (vars: TVars) => Promise<TData>;
  /** RFC 9457 `instance` for errors; may depend on the mutation variables. */
  instance: string | ((vars: TVars) => string);
  /** Query keys (hierarchical, narrow) to invalidate after success. */
  invalidates?: readonly QueryKey[];
  /** Runs after a successful mutation, before invalidations settle. */
  onSuccess?: (data: TData, vars: TVars) => void;
}

/**
 * `useMutation` that invalidates targeted keys on success, surfaces failures
 * as an error toast, and exposes the normalized `problemError` (cleared via
 * `reset()`) for inline `ProblemDetailsBanner`s.
 */
export function useKestrelMutation<TData, TVars = void>({
  mutationFn,
  instance,
  invalidates = [],
  onSuccess,
}: KestrelMutationConfig<TData, TVars>) {
  const queryClient = useQueryClient();
  // Dynamic instances are only resolved once variables exist (i.e. after
  // `mutate` was called); idle renders get a generic fallback.
  const resolveInstance = (vars: TVars | undefined): string => {
    if (typeof instance !== "function") return instance;
    return vars === undefined ? "/v1" : instance(vars);
  };

  const mutation = useMutation<TData, Error, TVars>({
    mutationFn,
    onSuccess: (data, vars) => {
      onSuccess?.(data, vars);
      return Promise.all(
        invalidates.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        )
      );
    },
    onError: (error, vars) => {
      const { problem } = normalizeProblemError(error, resolveInstance(vars));
      if (
        error instanceof KestrelRestError &&
        error.code === "SOLE_OWNER_DEMOTION_FORBIDDEN"
      ) {
        toast.error("Sole owner can't be changed", {
          description:
            "Every workspace needs at least one owner. Promote another member to OWNER first.",
        });
        return;
      }
      toast.error(problem.title, { description: problem.detail });
    },
  });

  const problemError = useProblemError(
    mutation.error,
    resolveInstance(mutation.variables)
  );
  return { ...mutation, problemError };
}
