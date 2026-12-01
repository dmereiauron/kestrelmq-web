"use client";

import * as React from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";

export interface TurnstileFieldProps {
  siteKey: string;
  onToken: (token: string | null) => void;
  /** Increment to reset the widget (e.g. after a failed submit). */
  resetKey: number;
}

/**
 * Cloudflare Turnstile widget. Always imported lazily (`next/dynamic`) and only rendered in cloud mode,
 * so self-hosted deployments never download or execute any Turnstile code.
 */
export default function TurnstileField({
  siteKey,
  onToken,
  resetKey,
}: TurnstileFieldProps) {
  const ref = React.useRef<TurnstileInstance | null>(null);

  React.useEffect(() => {
    if (resetKey > 0) ref.current?.reset();
  }, [resetKey]);

  return (
    <Turnstile
      ref={ref}
      siteKey={siteKey}
      options={{ theme: "dark", size: "flexible" }}
      onSuccess={onToken}
      onExpire={() => onToken(null)}
      onError={() => onToken(null)}
    />
  );
}
