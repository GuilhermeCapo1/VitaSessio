// Inicialização do Sentry para o runtime Edge (Middleware do Next.js e Edge API Routes)
// O runtime Edge não suporta todas as APIs do Node.js — o SDK usa um subset compatível
import * as Sentry from "@sentry/nextjs"

Sentry.init({
  dsn: process.env.SENTRY_DSN,

  // Mantido baixo porque o Edge executa em todo request do middleware
  tracesSampleRate: 0.1,

  environment: process.env.NODE_ENV,

  debug: false,
})
