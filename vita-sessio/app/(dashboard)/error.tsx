"use client"

// Barreira de erro do dashboard — captura falhas em qualquer rota dentro de (dashboard)
import { useEffect } from "react"
import * as Sentry from "@sentry/nextjs"

interface Props {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErroDashboard({ error, reset }: Props) {
  useEffect(() => {
    // Envia o erro ao Sentry para rastreamento em produção
    Sentry.captureException(error)
    // Mantém o log local para depuração durante desenvolvimento
    console.error("[ErroDashboard]", error)
  }, [error])

  return (
    <div
      style={{ backgroundColor: "#F7F4F2" }}
      className="flex min-h-screen items-center justify-center px-4"
    >
      <div className="text-center max-w-md">
        <h1
          style={{ color: "#1E2A3A" }}
          className="text-2xl font-semibold mb-2"
        >
          Algo deu errado
        </h1>
        <p style={{ color: "#1E2A3A" }} className="text-sm opacity-70 mb-8">
          Um erro inesperado aconteceu. Tente novamente.
        </p>
        <button
          onClick={reset}
          style={{ backgroundColor: "#C9847A" }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "#B5706A")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "#C9847A")
          }
          className="px-6 py-2.5 text-white text-sm font-medium rounded-md transition-colors"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  )
}
