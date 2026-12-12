import { hostname, networkInterfaces } from "node:os";

import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const baseConfig: NextConfig = {
  output: "standalone",
};

/**
 * This machine's own name and LAN/Tailscale addresses. A phone opens the dev
 * server by one of them, and Next refuses to hydrate a page opened from an
 * origin that is not allowed, so a hardcoded list breaks on the next machine.
 */
function localDevOrigins(): string[] {
  const addresses = Object.values(networkInterfaces())
    .flat()
    .filter((net) => net?.family === "IPv4" && !net.internal)
    .map((net) => net!.address);
  return [hostname(), ...addresses];
}

export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      ...baseConfig,
      // Dev-only reverse-proxy emulation: same-origin /api like production
      // (Traefik routes PathPrefix(/api) to the backend before Next sees it).
      // Dev-gated deliberately — external rewrites in standalone builds have
      // known issues, and Next's proxy buffers streaming (matters if SSE ever lands).
      async rewrites() {
        return [
          {
            source: "/api/:path*",
            destination: "http://localhost:8912/api/:path*",
          },
        ];
      },
      allowedDevOrigins: [...localDevOrigins(), "m1-mbp.spitz-sailfin.ts.net"],
    };
  }
  return baseConfig;
}
