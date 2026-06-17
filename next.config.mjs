/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // fastembed pulls in native .node binaries (onnxruntime, tokenizers) that
  // webpack cannot bundle. Keep them external so they are require()'d at runtime
  // on the server only.
  experimental: {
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
