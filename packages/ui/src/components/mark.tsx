import type { ComponentProps } from "react";
import { BRAND_AMBER, BRAND_BACKGROUND, DIVING_WING_PATH } from "../config/brand";

export function KestrelMark(props: ComponentProps<"svg">) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none" {...props}>
      <rect width="32" height="32" rx="6" fill={BRAND_BACKGROUND} />
      <path d={DIVING_WING_PATH} fill={BRAND_AMBER} />
    </svg>
  );
}
