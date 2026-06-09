"use client"

// Barreira de erro raiz — captura falhas fora do dashboard (layout raiz, páginas públicas, etc.)
import { useEffect } from "react"

interface Props {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErroRaiz({ error, reset }: Props) {
  useEffect(() => {
    // Registra o erro no console para depuração
    console.error("[ErroRaiz]", error)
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
