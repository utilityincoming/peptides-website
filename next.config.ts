import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  // Records are read at build time only. Keep the files, drafts included, out of server bundles.
  outputFileTracingExcludes: { "/**": ["./data/**"] },
};

export default config;
