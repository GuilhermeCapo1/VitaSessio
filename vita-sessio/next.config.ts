import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // Organização e projeto no Sentry — configurar via variáveis de ambiente
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  // Upload de source maps apenas em produção para não expor código-fonte em dev
  // Em produção, defina também SENTRY_AUTH_TOKEN (obter em sentry.io > Settings > Auth Tokens)
  sourcemaps: {
    disable: process.env.NODE_ENV !== "production",
  },

  // Oculta os source maps do bundle entregue ao cliente mesmo quando o upload está ativo
  hideSourceMaps: true,

  // Suprime logs do plugin durante o build (CI já tem seus próprios logs)
  silent: true,

  // Desabilita telemetria do próprio SDK do Sentry
  telemetry: false,
});
