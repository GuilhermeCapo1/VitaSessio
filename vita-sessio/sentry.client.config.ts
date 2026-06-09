// Inicialização do Sentry para o bundle do navegador (Client Components e páginas)
import * as Sentry from "@sentry/nextjs"

Sentry.init({
  // DSN público — visível no browser, por isso usa a variável NEXT_PUBLIC_
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Apenas 10 % das transações são enviadas como traces; erros são sempre capturados
  tracesSampleRate: 0.1,

  // Separa os eventos por ambiente para não misturar erros de dev com produção
  environment: process.env.NODE_ENV,

  // Replay de sessão desativado — não usamos essa feature
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,

  // Em desenvolvimento, imprime os eventos no console em vez de enviá-los
  // Útil para depurar a integração sem poluir o projeto no Sentry
  debug: false,
})
