/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Disable build-time file tracing. It is only needed for `output: "standalone"`
  // (which we don't use) and is the most memory-heavy build step — it OOM/thrashes
  // small (512 MB) hosts while walking the large native onnxruntime deps. Skipping
  // it lets the build finish on constrained servers; `next start` does not need it.
  outputFileTracing: false,
  // fastembed pulls in native .node binaries (onnxruntime, tokenizers) that
  // webpack cannot bundle. Keep them external so they are require()'d at runtime
  // on the server only.
  experimental: {
    // Constrain build parallelism so the build fits in a small (512 MB) host.
    // Multiple static-generation workers each load the full module graph and
    // spike memory; one worker is slower but completes without thrashing.
    cpus: 1,
    workerThreads: false,
    serverActions: {
      allowedOrigins: process.env.ALLOWED_ORIGINS?.split(",") ?? [],
    },
    serverComponentsExternalPackages: [
      "fastembed",
      "onnxruntime-node",
      "@anush008/tokenizers",
    ],
  },
};

export default nextConfig;
