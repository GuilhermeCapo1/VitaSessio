"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, FileText, Search } from "lucide-react";
import { obterHeadersAuth } from "@/lib/auth-client";

type Prontuario = {
  id: string;
  sessaoId: string;
  dados: string | null;
  avaliacao: string | null;
  plano: string | null;
  sessao: { dataHora: string; duracaoMin: number; status: string };
  paciente: { id: string; nome: string };
};

type SessaoPendente = {
  id: string;
  dataHora: string;
  duracaoMin: number;
  paciente: { id: string; nome: string };
};

export default function PaginaProntuarios() {
  const [prontuarios, setProntuarios] = useState<Prontuario[]>([]);
  const [pendentes, setPendentes] = useState<SessaoPendente[]>([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      const headers = await obterHeadersAuth();
      const [respProntuarios, respPendentes] = await Promise.all([
        fetch("/api/prontuarios", { headers }),
        fetch("/api/prontuarios?pendentes=true", { headers }),
      ]);
      if (respProntuarios.ok) setProntuarios(await respProntuarios.json());
      if (respPendentes.ok) setPendentes(await respPendentes.json());
      setCarregando(false);
    }
    carregar();
  }, []);

  const prontuariosFiltrados = busca
    ? prontuarios.filter((p) =>
        p.paciente.nome.toLowerCase().includes(busca.toLowerCase())
      )
    : prontuarios;

  const pendentesFiltrados = busca
    ? pendentes.filter((s) =>
        s.paciente.nome.toLowerCase().includes(busca.toLowerCase())
      )
    : pendentes;

  const totalRegistros = prontuarios.length + pendentes.length;

  return (
    <div className="px-6 md:px-10 py-10 max-w-3xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl text-[#1E2A3A]">Prontuários</h1>
          <p className="text-sm text-[#1E2A3A]/50 mt-1">
            {carregando
              ? ""
              : `${totalRegistros} registro${totalRegistros !== 1 ? "s" : ""}${pendentes.length > 0 ? ` · ${pendentes.length} pendente${pendentes.length !== 1 ? "s" : ""}` : ""}`}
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
      ) : totalRegistros === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <FileText size={32} className="text-[#1E2A3A]/15 mb-3" />
          <p className="text-sm text-[#1E2A3A]/35">
            {busca
              ? "Nenhum prontuário encontrado."
              : "Nenhum prontuário registrado ainda."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pendentes de preenchimento */}
          {pendentesFiltrados.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold tracking-widest uppercase text-amber-600/80 mb-3 flex items-center gap-1.5">
                <ClipboardList size={13} />
                Pendentes de preenchimento ({pendentesFiltrados.length})
              </h2>
              <div className="space-y-2">
                {pendentesFiltrados.map((s) => {
                  const dataFormatada = new Date(s.dataHora).toLocaleDateString(
                    "pt-BR",
                    { day: "numeric", month: "short", year: "numeric" }
                  );
                  const horaFormatada = new Date(s.dataHora).toLocaleTimeString(
                    "pt-BR",
                    { hour: "2-digit", minute: "2-digit" }
                  );
                  return (
                    <Link
                      key={s.id}
                      href={`/prontuarios/${s.id}`}
                      className="flex items-center justify-between gap-4 bg-amber-50 border border-amber-200/70 rounded-lg px-5 py-4 hover:border-amber-400/60 hover:shadow-sm transition-all duration-150 group"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1E2A3A] group-hover:text-amber-700 transition-colors">
                          {s.paciente.nome}
                        </p>
                        <p className="text-xs text-[#1E2A3A]/45 mt-0.5">
                          {dataFormatada} às {horaFormatada} · {s.duracaoMin} min
                        </p>
                        <p className="text-xs text-amber-600/70 mt-1.5 font-medium">
                          Preencher prontuário →
                        </p>
                      </div>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 bg-amber-100 text-amber-700">
                        Pendente
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Prontuários preenchidos */}
          {prontuariosFiltrados.length > 0 && (
            <div>
              {pendentesFiltrados.length > 0 && (
                <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40 mb-3">
                  Preenchidos ({prontuariosFiltrados.length})
                </h2>
              )}
              <div className="space-y-2">
                {prontuariosFiltrados.map((p) => {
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
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 mt-0.5 bg-[#2E7D5E]/10 text-[#2E7D5E]">
                        Realizada
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
