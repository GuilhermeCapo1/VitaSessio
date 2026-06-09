// Inicialização do Sentry para o runtime Node.js (Server Components, API Routes, Server Actions)
import * as Sentry from "@sentry/nextjs"

Sentry.init({
  // DSN server-side — NÃO deve ser exposto ao cliente (sem prefixo NEXT_PUBLIC_)
  dsn: process.env.SENTRY_DSN,

  // Apenas 10 % das transações; erros são sempre capturados independente desta taxa
  tracesSampleRate: 0.1,

  // Separa eventos por ambiente
  environment: process.env.NODE_ENV,

  debug: false,
})
