"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Sparkles,
} from "lucide-react";
import { obterHeadersAuth } from "@/lib/auth-client";
import { Gravador } from "@/components/ia/Gravador";
import { labelAbordagem } from "@/lib/templates-prontuario";

type Sessao = {
  dataHora: string;
  duracaoMin: number;
  status: string;
  paciente: { id: string; nome: string };
  profissional?: { especialidade: string };
};

type Prontuario = {
  id: string;
  dados: string | null;
  avaliacao: string | null;
  plano: string | null;
  transcricao: string | null;
  geradoPorIA: boolean;
  abordagemUtilizada: string | null;
  comportamento: string | null;
  intervencao: string | null;
  resposta: string | null;
  subjetivo: string | null;
  objetivo: string | null;
  evolucaoLivre: string | null;
};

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
    el.style.height = `${Math.max(el.scrollHeight, 120)}px`;
  }, [valor]);

  return (
    <div className="space-y-1.5">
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
        rows={5}
        className="w-full px-3 py-2.5 border border-[#D4C5C0] bg-white rounded-md text-sm text-[#1E2A3A] placeholder:text-[#1E2A3A]/30 focus:outline-none focus:border-[#C9847A] resize-none transition-colors duration-200 leading-relaxed"
      />
    </div>
  );
}

export default function PaginaProntuario() {
  const params = useParams();
  const sessaoId = params.sessaoId as string;

  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [especialidade, setEspecialidade] = useState("psicologia");
  const [abordagemPerfil, setAbordagemPerfil] = useState("");
  const [abordagemSelecionada, setAbordagemSelecionada] = useState("");
  const [abordagemUtilizada, setAbordagemUtilizada] = useState<string | null>(null);
  const [prontuarioId, setProntuarioId] = useState<string | null>(null);
  const [dados, setDados] = useState("");
  const [avaliacao, setAvaliacao] = useState("");
  const [plano, setPlano] = useState("");
  const [transcricao, setTranscricao] = useState("");
  const [transcricaoAberta, setTranscricaoAberta] = useState(false);
  const [geradoPorIA, setGeradoPorIA] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [feedback, setFeedback] = useState<"sucesso" | "erro" | null>(null);
  const [erroIA, setErroIA] = useState<string | null>(null);
  const [modeloProntuario, setModeloProntuario] = useState<"DAP" | "BIRP" | "SOAP" | "livre">("DAP");
  const [pacienteAutorizouGravacao, setPacienteAutorizouGravacao] = useState(false);
  const [comportamento, setComportamento] = useState("");
  const [intervencao, setIntervencao] = useState("");
  const [resposta, setResposta] = useState("");
  const [subjetivo, setSubjetivo] = useState("");
  const [objetivo, setObjetivo] = useState("");
  const [evolucaoLivre, setEvolucaoLivre] = useState("");

  const obterHeaders = useCallback(async () => {
    return await obterHeadersAuth();
  }, []);

  useEffect(() => {
    async function carregar() {
      const headers = await obterHeaders();

      const [respSessao, respProntuario, respProfissional] = await Promise.all([
        fetch(`/api/sessoes/${sessaoId}`, { headers }),
        fetch(`/api/prontuarios?sessaoId=${sessaoId}`, { headers }),
        fetch("/api/profissionais/eu", { headers }),
      ]);

      let sessaoCarregada: Sessao | null = null;
      if (respSessao.ok) {
        sessaoCarregada = await respSessao.json();
        setSessao(sessaoCarregada);
      }
      if (respProfissional.ok) {
        const prof = await respProfissional.json();
        setEspecialidade(prof.especialidade ?? "psicologia");
        setAbordagemPerfil(prof.abordagemTeorica ?? "");
        setAbordagemSelecionada(prof.abordagemTeorica ?? "");
      }

      if (sessaoCarregada) {
        const respPaciente = await fetch(`/api/pacientes/${sessaoCarregada.paciente.id}`, { headers });
        if (respPaciente.ok) {
          const pac = await respPaciente.json();
          setModeloProntuario(pac.modeloProntuario ?? "DAP");
          setPacienteAutorizouGravacao(pac.consentimentoGravacao ?? false);
        }
      }

      if (respProntuario.ok) {
        const p: Prontuario = await respProntuario.json();
        setProntuarioId(p.id);
        setDados(p.dados ?? "");
        setAvaliacao(p.avaliacao ?? "");
        setPlano(p.plano ?? "");
        setTranscricao(p.transcricao ?? "");
        setGeradoPorIA(p.geradoPorIA);
        setAbordagemUtilizada(p.abordagemUtilizada ?? null);
        if (p.abordagemUtilizada) setAbordagemSelecionada(p.abordagemUtilizada);
        setComportamento(p.comportamento ?? "");
        setIntervencao(p.intervencao ?? "");
        setResposta(p.resposta ?? "");
        setSubjetivo(p.subjetivo ?? "");
        setObjetivo(p.objetivo ?? "");
        setEvolucaoLivre(p.evolucaoLivre ?? "");
      }

      setCarregando(false);
    }
    carregar();
  }, [sessaoId, obterHeaders]);

  function aoTranscricaoConcluida(t: string, pId: string) {
    setTranscricao(t);
    if (pId) setProntuarioId(pId);
    setTranscricaoAberta(true);
  }

  async function gerarComIA() {
    if (!transcricao.trim()) return;
    setGerando(true);
    setErroIA(null);

    try {
      const headers = await obterHeaders();
      const resp = await fetch("/api/resumir", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ transcricao, modelo: modeloProntuario }),
      });

      if (!resp.ok) {
        const json = await resp.json();
        throw new Error(json.erro ?? "Erro ao gerar resumo");
      }

      const resultado = await resp.json();
      if (modeloProntuario === "DAP") {
        setDados(resultado.dados ?? "");
        setAvaliacao(resultado.avaliacao ?? "");
        setPlano(resultado.plano ?? "");
      } else if (modeloProntuario === "BIRP") {
        setComportamento(resultado.comportamento ?? "");
        setIntervencao(resultado.intervencao ?? "");
        setResposta(resultado.resposta ?? "");
        setPlano(resultado.plano ?? "");
      } else if (modeloProntuario === "SOAP") {
        setSubjetivo(resultado.subjetivo ?? "");
        setObjetivo(resultado.objetivo ?? "");
        setAvaliacao(resultado.avaliacao ?? "");
        setPlano(resultado.plano ?? "");
      } else if (modeloProntuario === "livre") {
        setEvolucaoLivre(resultado.evolucaoLivre ?? "");
      }
      setGeradoPorIA(true);
    } catch (e) {
      setErroIA(e instanceof Error ? e.message : "Erro ao gerar com IA");
    } finally {
      setGerando(false);
    }
  }

  async function salvar() {
    setSalvando(true);
    setFeedback(null);
    const headers = await obterHeaders();

    const corpoBase = { modeloUsado: modeloProntuario, transcricao, ...(geradoPorIA && { geradoPorIA: true }) };
    const camposPorModelo = {
      DAP:   { dados, avaliacao, plano },
      BIRP:  { comportamento, intervencao, resposta, plano },
      SOAP:  { subjetivo, objetivo, avaliacao, plano },
      livre: { evolucaoLivre },
    };
    const corpo = { ...corpoBase, ...camposPorModelo[modeloProntuario] };

    let ok = false;

    if (prontuarioId) {
      const resp = await fetch(`/api/prontuarios/${prontuarioId}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      ok = resp.ok;
    } else {
      const resp = await fetch("/api/prontuarios", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ sessaoId, ...corpo }),
      });
      if (resp.ok) {
        const p: Prontuario = await resp.json();
        setProntuarioId(p.id);
        ok = true;
      }
    }

    setFeedback(ok ? "sucesso" : "erro");
    setSalvando(false);
    if (ok) setTimeout(() => setFeedback(null), 3000);
  }

  if (carregando) {
    return (
      <div className="px-8 md:px-10 py-10 text-[#1E2A3A]/30 text-sm">
        Carregando...
      </div>
    );
  }

  const dataSessao = sessao
    ? new Date(sessao.dataHora).toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";
  const horaSessao = sessao
    ? new Date(sessao.dataHora).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className="px-6 md:px-10 py-10 max-w-2xl">
      {/* Voltar */}
      {sessao && (
        <Link
          href={`/pacientes/${sessao.paciente.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-[#1E2A3A]/50 hover:text-[#1E2A3A] transition-colors mb-8"
        >
          <ArrowLeft size={15} />
          Voltar para {sessao.paciente.nome.split(" ")[0]}
        </Link>
      )}

      {/* Cabeçalho */}
      <div className="mb-8">
        <h1 className="font-display text-3xl text-[#1E2A3A]">Prontuário</h1>
        {sessao && (
          <div className="mt-2 space-y-0.5">
            <p className="text-sm font-medium text-[#1E2A3A]/70">
              {sessao.paciente.nome}
            </p>
            <p className="text-sm text-[#1E2A3A]/45 capitalize">
              {dataSessao} às {horaSessao} · {sessao.duracaoMin} min
            </p>
          </div>
        )}
        {abordagemUtilizada && (
          <span className="inline-block mt-3 text-xs px-2.5 py-1 rounded-full bg-[#1E2A3A]/8 text-[#1E2A3A]/55 border border-[#D4C5C0]/60">
            Gerado com abordagem: {labelAbordagem(abordagemUtilizada)}
          </span>
        )}
      </div>

      <div className="space-y-6">
        {/* Gravador */}
        <p className="text-xs text-[#1E2A3A]/50">
          {pacienteAutorizouGravacao
            ? "🔴 Gravação autorizada — capture o áudio da sessão completa"
            : "🎙️ Grave um resumo em áudio das suas anotações"}
        </p>
        <Gravador
          sessaoId={sessaoId}
          prontuarioId={prontuarioId}
          comDiarizacao={pacienteAutorizouGravacao}
          onTranscricao={aoTranscricaoConcluida}
        />

        {/* Seletor de abordagem — apenas psicologia */}
        {especialidade === "psicologia" && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#1E2A3A]/55 block">
              Abordagem teórica para esta geração
            </label>
            <select
              value={abordagemSelecionada}
              onChange={(e) => setAbordagemSelecionada(e.target.value)}
              className="h-9 w-full border border-[#D4C5C0] bg-white rounded-md px-3 text-sm text-[#1E2A3A] focus:outline-none focus:border-[#C9847A] transition-colors"
            >
              <option value="">Sem abordagem específica</option>
              <option value="psicanalise">Psicanálise / Psicodinâmica</option>
              <option value="tcc">Cognitivo-Comportamental (TCC)</option>
              <option value="humanista">Humanista / Centrada na Pessoa</option>
              <option value="gestalt">Gestalt</option>
              <option value="sistemica">Sistêmica</option>
              <option value="transpessoal">Transpessoal</option>
              <option value="integrativa">Integrativa / Eclética</option>
            </select>
            {abordagemPerfil && (
              <p className="text-xs text-[#1E2A3A]/40">
                Padrão do seu perfil: {labelAbordagem(abordagemPerfil)}. Altere apenas se quiser usar outra para este paciente.
              </p>
            )}
          </div>
        )}

        {/* Botão Gerar com IA (visível quando há transcrição) */}
        {transcricao.trim() && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-3">
              <button
                onClick={gerarComIA}
                disabled={gerando}
                className="flex items-center gap-2 px-4 py-2 border border-[#C9847A] text-[#C9847A] bg-white hover:bg-[#FDF5F4] rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none"
              >
                {gerando ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Sparkles size={14} />
                )}
                {gerando ? "Gerando prontuário..." : "Gerar com IA"}
              </button>
              {geradoPorIA && !gerando && (
                <span className="text-xs text-[#1E2A3A]/40">
                  Gerado pela IA — revise antes de salvar
                </span>
              )}
            </div>
            {erroIA && (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <AlertCircle size={12} />
                {erroIA}
              </p>
            )}
          </div>
        )}

        {/* Campos do prontuário */}
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#1E2A3A]/8 text-[#1E2A3A]/50 self-start">
          Modelo: {modeloProntuario}
        </span>

        {modeloProntuario === "DAP" && (
          <>
            <AutoTextarea id="dados" label="D — Dados" descricao="Relato e observações da sessão" valor={dados} onChange={setDados} placeholder="O que o paciente trouxe, relatou e sentiu..." />
            <AutoTextarea id="avaliacao" label="A — Avaliação" descricao="Interpretação clínica" valor={avaliacao} onChange={setAvaliacao} placeholder="Padrões observados, hipóteses, evolução..." />
            <AutoTextarea id="plano" label="P — Plano" descricao="Próximos passos" valor={plano} onChange={setPlano} placeholder="Tarefas, temas para próxima sessão, encaminhamentos..." />
          </>
        )}

        {modeloProntuario === "BIRP" && (
          <>
            <AutoTextarea id="comportamento" label="B — Comportamento" descricao="Como o paciente se apresentou e o que trouxe" valor={comportamento} onChange={setComportamento} placeholder="Comportamento, conteúdo relatado, apresentação..." />
            <AutoTextarea id="intervencao" label="I — Intervenção" descricao="O que você fez como profissional" valor={intervencao} onChange={setIntervencao} placeholder="Técnicas aplicadas, perguntas, condutas..." />
            <AutoTextarea id="resposta" label="R — Resposta" descricao="Como o paciente reagiu" valor={resposta} onChange={setResposta} placeholder="Reações, insights, resistências observadas..." />
            <AutoTextarea id="plano-birp" label="P — Plano" descricao="Próximos passos" valor={plano} onChange={setPlano} placeholder="Encaminhamentos, tarefas, metas..." />
          </>
        )}

        {modeloProntuario === "SOAP" && (
          <>
            <AutoTextarea id="subjetivo" label="S — Subjetivo" descricao="O que o paciente relatou" valor={subjetivo} onChange={setSubjetivo} placeholder="Queixas, sintomas, percepções subjetivas..." />
            <AutoTextarea id="objetivo" label="O — Objetivo" descricao="O que você observou" valor={objetivo} onChange={setObjetivo} placeholder="Comportamento, afeto, dados objetivos..." />
            <AutoTextarea id="avaliacao-soap" label="A — Avaliação" descricao="Análise clínica integrada" valor={avaliacao} onChange={setAvaliacao} placeholder="Hipóteses, diagnóstico funcional, evolução..." />
            <AutoTextarea id="plano-soap" label="P — Plano" descricao="Conduta" valor={plano} onChange={setPlano} placeholder="Intervenções, orientações, encaminhamentos..." />
          </>
        )}

        {modeloProntuario === "livre" && (
          <AutoTextarea id="evolucaoLivre" label="Evolução clínica" descricao="Narrativa livre da sessão" valor={evolucaoLivre} onChange={setEvolucaoLivre} placeholder="Descreva a sessão em narrativa clínica livre..." />
        )}

        {/* Botão salvar */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={salvar}
            disabled={salvando}
            className="px-6 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none"
          >
            {salvando ? "Salvando..." : "Salvar prontuário"}
          </button>

          {feedback === "sucesso" && (
            <span className="flex items-center gap-1.5 text-sm text-[#2E7D5E]">
              <CheckCircle size={15} />
              Salvo com sucesso
            </span>
          )}
          {feedback === "erro" && (
            <span className="flex items-center gap-1.5 text-sm text-[#C0392B]">
              <AlertCircle size={15} />
              Erro ao salvar. Tente novamente.
            </span>
          )}
        </div>

        {/* Transcrição colapsável */}
        <div className="border border-[#D4C5C0]/60 rounded-lg overflow-hidden">
          <button
            onClick={() => setTranscricaoAberta((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-[#1E2A3A]/60 hover:bg-[#F7F4F2] transition-colors"
          >
            <span className="font-medium">Transcrição da sessão</span>
            {transcricaoAberta ? (
              <ChevronUp size={16} />
            ) : (
              <ChevronDown size={16} />
            )}
          </button>
          {transcricaoAberta && (
            <div className="px-4 pb-4 border-t border-[#D4C5C0]/40">
              {transcricao ? (
                <p className="text-sm text-[#1E2A3A]/70 leading-relaxed whitespace-pre-wrap pt-3">
                  {transcricao}
                </p>
              ) : (
                <p className="text-sm text-[#1E2A3A]/35 pt-3">
                  Nenhuma transcrição disponível. Grave a sessão acima e clique
                  em &ldquo;Transcrever com IA&rdquo;.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
