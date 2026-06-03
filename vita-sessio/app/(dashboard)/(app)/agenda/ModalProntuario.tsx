"use client";

import { useEffect, useRef, useState } from "react";
import { X, CheckCircle, AlertCircle } from "lucide-react";
import { obterHeadersAuth } from "@/lib/auth-client";

type Props = {
  aberto: boolean;
  sessaoId: string;
  pacienteNome: string;
  dataHora: string;
  onFechar: () => void;
};

const ABORDAGENS = [
  { valor: "psicanalise",   rotulo: "Psicanálise / Psicodinâmica" },
  { valor: "tcc",           rotulo: "Cognitivo-Comportamental (TCC)" },
  { valor: "humanista",     rotulo: "Humanista / Centrada na Pessoa" },
  { valor: "gestalt",       rotulo: "Gestalt" },
  { valor: "sistemica",     rotulo: "Sistêmica" },
  { valor: "transpessoal",  rotulo: "Transpessoal" },
  { valor: "integrativa",   rotulo: "Integrativa / Eclética" },
] as const;

function AutoTextarea({
  id,
  label,
  descricao,
  valor,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  descricao: string;
  valor: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 100)}px`;
  }, [valor]);

  return (
    <div className="space-y-1">
      <div>
        <label htmlFor={id} className="text-sm font-semibold text-[#1E2A3A]">
          {label}
        </label>
        <p className="text-xs text-[#1E2A3A]/45 mt-0.5">{descricao}</p>
      </div>
      <textarea
        id={id}
        ref={ref}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={4}
        className="w-full px-3 py-2.5 border border-[#D4C5C0] bg-white rounded-md text-sm text-[#1E2A3A] placeholder:text-[#1E2A3A]/30 focus:outline-none focus:border-[#C9847A] resize-none transition-colors duration-200 leading-relaxed"
      />
    </div>
  );
}

export function ModalProntuario({ aberto, sessaoId, pacienteNome, dataHora, onFechar }: Props) {
  const [prontuarioId, setProntuarioId] = useState<string | null>(null);
  const [dados, setDados] = useState("");
  const [avaliacao, setAvaliacao] = useState("");
  const [plano, setPlano] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<"sucesso" | "erro" | null>(null);
  const [especialidade, setEspecialidade] = useState("psicologia");
  const [abordagemSelecionada, setAbordagemSelecionada] = useState("");

  useEffect(() => {
    if (!aberto || !sessaoId) return;

    setDados("");
    setAvaliacao("");
    setPlano("");
    setProntuarioId(null);
    setFeedback(null);

    async function carregarExistente() {
      const headers = await obterHeadersAuth();

      const [respProntuario, respProfissional] = await Promise.all([
        fetch(`/api/prontuarios?sessaoId=${sessaoId}`, { headers }),
        fetch("/api/profissionais/eu", { headers }),
      ]);

      if (respProfissional.ok) {
        const prof = await respProfissional.json();
        setEspecialidade(prof.especialidade ?? "psicologia");
        setAbordagemSelecionada(prof.abordagemTeorica ?? "");
      }

      if (respProntuario.ok) {
        const p = await respProntuario.json();
        setProntuarioId(p.id);
        setDados(p.dados ?? "");
        setAvaliacao(p.avaliacao ?? "");
        setPlano(p.plano ?? "");
      }
    }
    carregarExistente();
  }, [aberto, sessaoId]);

  async function salvar() {
    setSalvando(true);
    setFeedback(null);

    const authHeaders = await obterHeadersAuth();
    const headers = {
      "Content-Type": "application/json",
      ...authHeaders,
    };
    const corpo = { dados, avaliacao, plano };

    let ok = false;
    if (prontuarioId) {
      const resp = await fetch(`/api/prontuarios/${prontuarioId}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(corpo),
      });
      ok = resp.ok;
    } else {
      const resp = await fetch("/api/prontuarios", {
        method: "POST",
        headers,
        body: JSON.stringify({ sessaoId, ...corpo }),
      });
      if (resp.ok) {
        const p = await resp.json();
        setProntuarioId(p.id);
        ok = true;
      }
    }

    setSalvando(false);
    if (ok) {
      setFeedback("sucesso");
      setTimeout(() => { setFeedback(null); onFechar(); }, 1500);
    } else {
      setFeedback("erro");
    }
  }

  if (!aberto) return null;

  const horaSessao = new Date(dataHora).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dataSessao = new Date(dataHora).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onFechar} />
      <div className="relative bg-[#F7F4F2] rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#D4C5C0]/60">
          <div>
            <h2 className="font-display text-xl text-[#1E2A3A]">Prontuário DAP</h2>
            <p className="text-xs text-[#1E2A3A]/50 mt-0.5">
              {pacienteNome} · {dataSessao} às {horaSessao}
            </p>
          </div>
          <button
            onClick={onFechar}
            className="text-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Campos DAP */}
        <div className="px-6 py-5 space-y-5">
          <AutoTextarea
            id="modal-dados"
            label="D — Dados"
            descricao="O que o paciente relatou durante a sessão"
            valor={dados}
            onChange={setDados}
            placeholder="Relato subjetivo do paciente: o que trouxe, como se sentiu, eventos da semana..."
          />
          <AutoTextarea
            id="modal-avaliacao"
            label="A — Avaliação"
            descricao="Interpretação clínica e observações"
            valor={avaliacao}
            onChange={setAvaliacao}
            placeholder="Análise clínica: padrões observados, hipóteses, evolução em relação às sessões anteriores..."
          />
          <AutoTextarea
            id="modal-plano"
            label="P — Plano"
            descricao="Próximos passos, tarefas e encaminhamentos"
            valor={plano}
            onChange={setPlano}
            placeholder="Tarefas para o paciente, temas para próxima sessão, encaminhamentos..."
          />

          {/* Seletor de abordagem — apenas para psicologia */}
          {especialidade === "psicologia" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#1E2A3A]/60 block">
                Abordagem teórica para esta geração
              </label>
              <select
                value={abordagemSelecionada}
                onChange={(e) => setAbordagemSelecionada(e.target.value)}
                className="h-9 w-full border border-[#D4C5C0] bg-white rounded-md px-3 text-sm text-[#1E2A3A] focus:outline-none focus:border-[#C9847A] transition-colors"
              >
                <option value="">Sem abordagem específica</option>
                {ABORDAGENS.map((a) => (
                  <option key={a.valor} value={a.valor}>
                    {a.rotulo}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[#1E2A3A]/40">
                Padrão: abordagem do seu perfil. Altere apenas se quiser usar outra para este paciente.
              </p>
            </div>
          )}

          {/* Ações */}
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={salvar}
              disabled={salvando}
              className="flex-1 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none"
            >
              {salvando ? "Salvando..." : "Salvar prontuário"}
            </button>
            <button
              type="button"
              onClick={onFechar}
              className="px-4 py-2.5 text-sm text-[#1E2A3A]/60 hover:text-[#1E2A3A] border border-[#D4C5C0] rounded-md transition-colors"
            >
              Preencher depois
            </button>
          </div>

          {feedback === "sucesso" && (
            <p className="flex items-center gap-1.5 text-sm text-[#2E7D5E]">
              <CheckCircle size={15} /> Prontuário salvo com sucesso.
            </p>
          )}
          {feedback === "erro" && (
            <p className="flex items-center gap-1.5 text-sm text-[#C0392B]">
              <AlertCircle size={15} /> Erro ao salvar. Tente novamente.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
