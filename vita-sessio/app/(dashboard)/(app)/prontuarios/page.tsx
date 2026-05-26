"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Search } from "lucide-react";
import { supabaseCliente } from "@/lib/supabase";

type Prontuario = {
  id: string;
  sessaoId: string;
  dados: string | null;
  avaliacao: string | null;
  plano: string | null;
  sessao: { dataHora: string; duracaoMin: number; status: string };
  paciente: { id: string; nome: string };
};

const COR_STATUS: Record<string, string> = {
  agendada: "bg-[#1E2A3A]/10 text-[#1E2A3A]",
  realizada: "bg-[#2E7D5E]/10 text-[#2E7D5E]",
  cancelada: "bg-[#9E9E9E]/15 text-[#6B6B6B]",
  falta: "bg-[#C9847A]/15 text-[#C9847A]",
};

const ROTULO_STATUS: Record<string, string> = {
  agendada: "Agendada",
  realizada: "Realizada",
  cancelada: "Cancelada",
  falta: "Falta",
};

export default function PaginaProntuarios() {
  const [prontuarios, setProntuarios] = useState<Prontuario[]>([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      const {
        data: { session },
      } = await supabaseCliente.auth.getSession();
      const token = session?.access_token;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const resp = await fetch("/api/prontuarios", { headers });
      if (resp.ok) setProntuarios(await resp.json());
      setCarregando(false);
    }
    carregar();
  }, []);

  const filtrados = busca
    ? prontuarios.filter((p) =>
        p.paciente.nome.toLowerCase().includes(busca.toLowerCase())
      )
    : prontuarios;

  return (
    <div className="px-6 md:px-10 py-10 max-w-3xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl text-[#1E2A3A]">Prontuários</h1>
          <p className="text-sm text-[#1E2A3A]/50 mt-1">
            {carregando ? "" : `${prontuarios.length} registro${prontuarios.length !== 1 ? "s" : ""}`}
          </p>
        </div>
      </div>

      {/* Busca */}
      <div className="relative mb-6">
        <Search
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1E2A3A]/30"
        />
        <input
          type="text"
          placeholder="Buscar por paciente..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="w-full h-10 pl-9 pr-3 border border-[#D4C5C0] bg-white rounded-md text-sm text-[#1E2A3A] placeholder:text-[#1E2A3A]/30 focus:outline-none focus:border-[#C9847A] transition-colors"
        />
      </div>

      {carregando ? (
        <p className="text-sm text-[#1E2A3A]/30">Carregando...</p>
      ) : filtrados.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <FileText size={32} className="text-[#1E2A3A]/15 mb-3" />
          <p className="text-sm text-[#1E2A3A]/35">
            {busca ? "Nenhum prontuário encontrado." : "Nenhum prontuário registrado ainda."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtrados.map((p) => {
            const preview = p.dados?.trim().slice(0, 100);
            const dataFormatada = new Date(p.sessao.dataHora).toLocaleDateString(
              "pt-BR",
              { day: "numeric", month: "short", year: "numeric" }
            );
            const horaFormatada = new Date(p.sessao.dataHora).toLocaleTimeString(
              "pt-BR",
              { hour: "2-digit", minute: "2-digit" }
            );

            return (
              <Link
                key={p.id}
                href={`/prontuarios/${p.sessaoId}`}
                className="flex items-start justify-between gap-4 bg-white border border-[#D4C5C0]/60 rounded-lg px-5 py-4 hover:border-[#C9847A]/50 hover:shadow-sm transition-all duration-150 group"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1E2A3A] group-hover:text-[#C9847A] transition-colors">
                    {p.paciente.nome}
                  </p>
                  <p className="text-xs text-[#1E2A3A]/45 mt-0.5">
                    {dataFormatada} às {horaFormatada} · {p.sessao.duracaoMin} min
                  </p>
                  {preview ? (
                    <p className="text-xs text-[#1E2A3A]/50 mt-2 line-clamp-2 leading-relaxed">
                      {preview}
                      {p.dados && p.dados.length > 100 ? "…" : ""}
                    </p>
                  ) : (
                    <p className="text-xs text-[#1E2A3A]/25 mt-2 italic">
                      Sem conteúdo preenchido
                    </p>
                  )}
                </div>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 mt-0.5 ${COR_STATUS[p.sessao.status] ?? "bg-[#1E2A3A]/10 text-[#1E2A3A]"}`}
                >
                  {ROTULO_STATUS[p.sessao.status] ?? p.sessao.status}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
