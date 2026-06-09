import Link from "next/link"

export default function NaoEncontrado() {
  return (
    <div className="min-h-screen bg-[#F7F4F2] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <p className="text-8xl font-bold text-[#1E2A3A]/8 leading-none select-none mb-6">
          404
        </p>
        <h1 className="text-2xl font-semibold text-[#1E2A3A] mb-3">
          Página não encontrada
        </h1>
        <p className="text-sm text-[#1E2A3A]/50 mb-8 leading-relaxed">
          O endereço que você tentou acessar não existe ou foi removido.
        </p>
        <Link
          href="/agenda"
          className="inline-block px-6 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white text-sm font-medium rounded-md transition-colors"
        >
          Voltar para a agenda
        </Link>
      </div>
    </div>
  )
}
