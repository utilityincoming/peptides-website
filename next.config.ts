import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  // CLAUDE.md holds this repo's instructions; stop `next dev` from writing AGENTS.md.
  agentRules: false,
  // Records are read at build time only. Keep the files, drafts included, out of server bundles.
  outputFileTracingExcludes: { "/**": ["./data/**"] },
};

export default config;
