import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // 관리 화면에서 올린 포스터 (Vercel Blob)
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
};

export default nextConfig;
