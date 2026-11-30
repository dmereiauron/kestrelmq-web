import * as React from "react";
import { RootProvider } from "fumadocs-ui/provider/next";

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <RootProvider theme={{ enabled: false }}>{children}</RootProvider>;
}
