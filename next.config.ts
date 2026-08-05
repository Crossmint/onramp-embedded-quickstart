import type { NextConfig } from "next";

// Supports running against a locally linked build of @crossmint/client-sdk-react-ui.
//
// transpilePackages pulls it into this app's module graph so it shares Next's React
// instance (without it, SSR hits "Cannot read properties of null (reading
// 'useContext')"). Do NOT also alias react/react-dom: Next aliases react to its own
// compiled copy and overriding that breaks Next's LayoutRouterContext.
//
// Transpiling also drags in the SDK's wallet-connector graph (Dynamic Labs,
// MetaMask SDK), which references optional React Native / node-only modules this app
// does not install. Stub them so the client bundle resolves.
const nextConfig: NextConfig = {
  transpilePackages: ["@crossmint/client-sdk-react-ui"],
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@react-native-async-storage/async-storage": false,
    };
    config.resolve.fallback = {
      ...config.resolve.fallback,
      "pino-pretty": false,
      encoding: false,
    };
    return config;
  },
};

export default nextConfig;
