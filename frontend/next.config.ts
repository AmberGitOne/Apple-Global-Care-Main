import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // NOTE: cacheComponents/partialPrefetching (Next's experimental Partial
  // Prerendering / "dynamic IO") are intentionally left off. This app is
  // fully client-rendered (AppShell is a client component driving everything
  // via the ported legacy runtime), so that experimental machinery adds no
  // benefit here and only produces noisy "Could not validate `instant`" /
  // "blocked-prerender metadata" diagnostics around redirect()/notFound()/
  // generateMetadata() in dev.
  // Pin Turbopack's workspace root to this folder: the repo also has a root
  // package-lock.json (for the root-level dev/build convenience scripts) one
  // level up, which Turbopack would otherwise warn about / mis-infer as the root.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
