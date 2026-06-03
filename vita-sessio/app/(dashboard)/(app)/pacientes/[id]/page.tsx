"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Pencil,
  Phone,
  Mail,
  CalendarDays,
  FileText,
  Archive,
  Plus,
  X,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";
import { obterHeadersAuth } from "@/lib/auth-client";

type Paciente = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  dataNascimento: string | null;
  observacoes: string | null;
  contatoEmergenciaNome: string | null;
  contatoEmergenciaTelefone: string | null;
  contatoEmergenciaRelacao: string | null;
  planoSaude: string | null;
  valorSessao: string | number | null;
  modeloProntuario: string | null;
  consentimentoGravacao: boolean;
  consentimentoGravacaoDataEm: string | null;
  criadoEm: string;
};

type Sessao = {
  id: string;
  dataHora: string;
  duracaoMin: number;
  valor: string | number;
  status: "agendada" | "realizada" | "cancelada" | "falta";
};

type ProntuarioItem = {
  id: string;
  sessaoId: string;
  dados: string | null;
  avaliacao: string | null;
  plano: string | null;
  sessao: { dataHora: string; duracaoMin: number; status: string };
};

type Medicamento = {
  id: string;
  nome: string;
  dosagem: string | null;
  frequencia: string | null;
  observacoes: string | null;
  ativo: boolean;
};

type Anamnese = {
  id: string;
  perfil: string;
  queixaPrincipal: string | null;
  historicoDoenca: string | null;
  historicoClinico: string | null;
  historicoFamiliar: string | null;
  habitosVida: string | null;
};

type Pacote = {
  id: string;
  nome: string;
  totalSessoes: number;
  sessoesUsadas: number;
  valorTotal: string | number;
  status: string;
};

const ROTULO_STATUS: Record<string, string> = {
  agendada: "Agendada",
  realizada: "Realizada",
  cancelada: "Cancelada",
  falta: "Falta",
};

const COR_STATUS: Record<string, string> = {
  agendada: "bg-[#1E2A3A]/10 text-[#1E2A3A]",
  realizada: "bg-[#2E7D5E]/10 text-[#2E7D5E]",
  cancelada: "bg-[#9E9E9E]/15 text-[#6B6B6B]",
  falta: "bg-[#C9847A]/15 text-[#C9847A]",
};

const PERFIS_ANAMNESE = [
  { valor: "adulto", rotulo: "Adulto" },
  { valor: "adolescente", rotulo: "Adolescente" },
  { valor: "crianca", rotulo: "Criança" },
] as const;

const MOTIVOS_ENCERRAMENTO: Record<string, string> = {
  alta: "Alta terapêutica",
  transferencia: "Transferência",
  interrupcao: "Interrupção",
  outro: "Outro",
};

type PlanoTerapeutico = {
  id: string;
  hipoteses: string | null;
  objetivos: string | null;
  abordagem: string | null;
  frequencia: string | null;
};

type EncerramentoCaso = {
  id: string;
  motivo: "alta" | "transferencia" | "interrupcao" | "outro" | null;
  resumoProcesso: string | null;
  evolucaoGeral: string | null;
  encaminhamentos: string | null;
  dataEncerramento: string | null;
};

function AutoTextareaSimples({
  valor,
  onChange,
  placeholder,
}: {
  valor: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 80)}px`;
  }, [valor]);

  return (
    <textarea
      ref={ref}
      value={valor}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={3}
      className="w-full px-3 py-2 border border-[#D4C5C0] bg-white rounded-md text-sm text-[#1E2A3A] placeholder:text-[#1E2A3A]/30 focus:outline-none focus:border-[#C9847A] resize-none transition-colors duration-200 leading-relaxed"
    />
  );
}

export default function PaginaDetalhesPaciente() {
  const params = useParams();
  const id = params.id as string;
  const roteador = useRouter();

  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [prontuarios, setProntuarios] = useState<ProntuarioItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [arquivando, setArquivando] = useState(false);

  // Informações adicionais
  const [editandoInfo, setEditandoInfo] = useState(false);
  const [salvandoInfo, setSalvandoInfo] = useState(false);
  const [dadosEmergencia, setDadosEmergencia] = useState({
    contatoEmergenciaNome: "",
    contatoEmergenciaTelefone: "",
    contatoEmergenciaRelacao: "",
    planoSaude: "",
    valorSessao: "",
    consentimentoGravacao: false,
  });
  const [profissional, setProfissional] = useState<{ valorSessaoPadrao: string | number } | null>(null);

  // Medicamentos
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [adicionandoMed, setAdicionandoMed] = useState(false);
  const [novoMed, setNovoMed] = useState({ nome: "", dosagem: "", frequencia: "", observacoes: "" });
  const [salvandoMed, setSalvandoMed] = useState(false);

  // Anamnese
  const [anamnese, setAnamnese] = useState<Anamnese | null>(null);
  const [editandoAnamnese, setEditandoAnamnese] = useState(false);
  const [salvandoAnamnese, setSalvandoAnamnese] = useState(false);
  const [feedbackAnamnese, setFeedbackAnamnese] = useState<"sucesso" | "erro" | null>(null);
  const [dadosAnamnese, setDadosAnamnese] = useState<Omit<Anamnese, "id">>({
    perfil: "adulto",
    queixaPrincipal: null,
    historicoDoenca: null,
    historicoClinico: null,
    historicoFamiliar: null,
    habitosVida: null,
  });

  // Modelo de prontuário
  const [modeloProntuario, setModeloProntuario] = useState("DAP");

  // Plano terapêutico
  const [planoTerapeutico, setPlanoTerapeutico] = useState<PlanoTerapeutico | null>(null);
  const [editandoPlano, setEditandoPlano] = useState(false);
  const [salvandoPlano, setSalvandoPlano] = useState(false);
  const [feedbackPlano, setFeedbackPlano] = useState<"sucesso" | "erro" | null>(null);
  const [dadosPlano, setDadosPlano] = useState({ hipoteses: "", objetivos: "", abordagem: "", frequencia: "" });

  // Encerramento de caso
  const [encerramentoCaso, setEncerramentoCaso] = useState<EncerramentoCaso | null>(null);
  const [editandoEncerramento, setEditandoEncerramento] = useState(false);
  const [salvandoEncerramento, setSalvandoEncerramento] = useState(false);
  const [feedbackEncerramento, setFeedbackEncerramento] = useState<"sucesso" | "erro" | null>(null);
  const [dadosEncerramento, setDadosEncerramento] = useState({ motivo: "", resumoProcesso: "", evolucaoGeral: "", encaminhamentos: "", dataEncerramento: "" });

  // Resumo IA
  const [resumoIA, setResumoIA] = useState<string | null>(null);
  const [gerandoResumo, setGerandoResumo] = useState(false);
  const [copiadoResumo, setCopiadoResumo] = useState(false);

  // Pacotes
  const [pacotes, setPacotes] = useState<Pacote[]>([]);
  const [adicionandoPacote, setAdicionandoPacote] = useState(false);
  const [novoPacote, setNovoPacote] = useState({ nome: "", totalSessoes: "10", valorTotal: "" });
  const [salvandoPacote, setSalvandoPacote] = useState(false);
  const [registrandoSessao, setRegistrandoSessao] = useState<string | null>(null);

  useEffect(() => {
    async function carregar() {
      const headers = await obterHeadersAuth();

      const [respPaciente, respSessoes, respProntuarios, respMeds, respAnamnese, respPacotes, respPlano, respEncerramento, respProfissional] =
        await Promise.all([
          fetch(`/api/pacientes/${id}`, { headers }),
          fetch(`/api/sessoes?pacienteId=${id}`, { headers }),
          fetch(`/api/prontuarios?pacienteId=${id}`, { headers }),
          fetch(`/api/medicamentos?pacienteId=${id}`, { headers }),
          fetch(`/api/anamnese?pacienteId=${id}`, { headers }),
          fetch(`/api/pacotes?pacienteId=${id}`, { headers }),
          fetch(`/api/plano-terapeutico?pacienteId=${id}`, { headers }),
          fetch(`/api/encerramento-caso?pacienteId=${id}`, { headers }),
          fetch("/api/profissionais/eu", { headers }),
        ]);

      if (respPaciente.ok) {
        const p = await respPaciente.json();
        setPaciente(p);
        setModeloProntuario(p.modeloProntuario ?? "DAP");
        setDadosEmergencia({
          contatoEmergenciaNome: p.contatoEmergenciaNome ?? "",
          contatoEmergenciaTelefone: p.contatoEmergenciaTelefone ?? "",
          contatoEmergenciaRelacao: p.contatoEmergenciaRelacao ?? "",
          planoSaude: p.planoSaude ?? "",
          valorSessao: p.valorSessao != null ? String(parseFloat(String(p.valorSessao)).toFixed(2)) : "",
          consentimentoGravacao: p.consentimentoGravacao ?? false,
        });
      } else {
        roteador.push("/pacientes");
      }
      if (respSessoes.ok) setSessoes(await respSessoes.json());
      if (respProntuarios.ok) setProntuarios(await respProntuarios.json());
      if (respMeds.ok) setMedicamentos(await respMeds.json());
      if (respPacotes.ok) setPacotes(await respPacotes.json());
      if (respAnamnese.ok) {
        const a = await respAnamnese.json();
        setAnamnese(a);
        setDadosAnamnese({
          perfil: a.perfil,
          queixaPrincipal: a.queixaPrincipal,
          historicoDoenca: a.historicoDoenca,
          historicoClinico: a.historicoClinico,
          historicoFamiliar: a.historicoFamiliar,
          habitosVida: a.habitosVida,
        });
      }
      if (respPlano.ok) {
        const pl = await respPlano.json();
        setPlanoTerapeutico(pl);
        setDadosPlano({
          hipoteses: pl.hipoteses ?? "",
          objetivos: pl.objetivos ?? "",
          abordagem: pl.abordagem ?? "",
          frequencia: pl.frequencia ?? "",
        });
      }
      if (respProfissional.ok) setProfissional(await respProfissional.json());
      if (respEncerramento.ok) {
        const enc = await respEncerramento.json();
        setEncerramentoCaso(enc);
        setDadosEncerramento({
          motivo: enc.motivo ?? "",
          resumoProcesso: enc.resumoProcesso ?? "",
          evolucaoGeral: enc.evolucaoGeral ?? "",
          encaminhamentos: enc.encaminhamentos ?? "",
          dataEncerramento: enc.dataEncerramento ? enc.dataEncerramento.slice(0, 10) : "",
        });
      }
      setCarregando(false);
    }
    carregar();
  }, [id, roteador]);

  async function aoArquivar() {
    if (!confirm("Arquivar este paciente? Ele não aparecerá mais na lista.")) return;
    setArquivando(true);
    const headers = await obterHeadersAuth();
    await fetch(`/api/pacientes/${id}`, { method: "DELETE", headers });
    roteador.push("/pacientes");
  }

  async function aoSalvarInfoAdicionais() {
    setSalvandoInfo(true);
    const headers = await obterHeadersAuth();
    const resp = await fetch(`/api/pacientes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(dadosEmergencia),
    });
    if (resp.ok) {
      const atualizado = await resp.json();
      setPaciente((prev) => (prev ? { ...prev, ...atualizado } : prev));
      setEditandoInfo(false);
    }
    setSalvandoInfo(false);
  }

  async function aoAlterarModeloProntuario(novoModelo: string) {
    setModeloProntuario(novoModelo);
    const headers = await obterHeadersAuth();
    await fetch(`/api/pacientes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ modeloProntuario: novoModelo }),
    });
  }

  async function aoSalvarPlano() {
    setSalvandoPlano(true);
    setFeedbackPlano(null);
    const headers = await obterHeadersAuth();
    const resp = await fetch("/api/plano-terapeutico", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({
        pacienteId: id,
        hipoteses: dadosPlano.hipoteses || null,
        objetivos: dadosPlano.objetivos || null,
        abordagem: dadosPlano.abordagem || null,
        frequencia: dadosPlano.frequencia || null,
      }),
    });
    if (resp.ok) {
      const salvo = await resp.json();
      setPlanoTerapeutico(salvo);
      setDadosPlano({
        hipoteses: salvo.hipoteses ?? "",
        objetivos: salvo.objetivos ?? "",
        abordagem: salvo.abordagem ?? "",
        frequencia: salvo.frequencia ?? "",
      });
      setFeedbackPlano("sucesso");
      setEditandoPlano(false);
      setTimeout(() => setFeedbackPlano(null), 3000);
    } else {
      setFeedbackPlano("erro");
    }
    setSalvandoPlano(false);
  }

  async function aoSalvarEncerramento() {
    setSalvandoEncerramento(true);
    setFeedbackEncerramento(null);
    const headers = await obterHeadersAuth();
    const resp = await fetch("/api/encerramento-caso", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({
        pacienteId: id,
        motivo: dadosEncerramento.motivo || undefined,
        resumoProcesso: dadosEncerramento.resumoProcesso || null,
        evolucaoGeral: dadosEncerramento.evolucaoGeral || null,
        encaminhamentos: dadosEncerramento.encaminhamentos || null,
        dataEncerramento: dadosEncerramento.dataEncerramento || null,
      }),
    });
    if (resp.ok) {
      const salvo = await resp.json();
      setEncerramentoCaso(salvo);
      setDadosEncerramento({
        motivo: salvo.motivo ?? "",
        resumoProcesso: salvo.resumoProcesso ?? "",
        evolucaoGeral: salvo.evolucaoGeral ?? "",
        encaminhamentos: salvo.encaminhamentos ?? "",
        dataEncerramento: salvo.dataEncerramento ? salvo.dataEncerramento.slice(0, 10) : "",
      });
      setFeedbackEncerramento("sucesso");
      setEditandoEncerramento(false);
      setTimeout(() => setFeedbackEncerramento(null), 3000);
    } else {
      setFeedbackEncerramento("erro");
    }
    setSalvandoEncerramento(false);
  }

  async function aoInativarMedicamento(medId: string) {
    const headers = await obterHeadersAuth();
    const resp = await fetch(`/api/medicamentos/${medId}`, { method: "DELETE", headers });
    if (resp.ok) {
      setMedicamentos((prev) => prev.filter((m) => m.id !== medId));
    }
  }

  async function aoAdicionarMedicamento() {
    if (!novoMed.nome.trim()) return;
    setSalvandoMed(true);
    const headers = await obterHeadersAuth();
    const resp = await fetch("/api/medicamentos", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ pacienteId: id, ...novoMed }),
    });
    if (resp.ok) {
      const criado = await resp.json();
      setMedicamentos((prev) => [...prev, criado]);
      setNovoMed({ nome: "", dosagem: "", frequencia: "", observacoes: "" });
      setAdicionandoMed(false);
    }
    setSalvandoMed(false);
  }

  async function aoSalvarAnamnese() {
    setSalvandoAnamnese(true);
    setFeedbackAnamnese(null);
    const headers = await obterHeadersAuth();

    const corpo = {
      perfil: dadosAnamnese.perfil,
      queixaPrincipal: dadosAnamnese.queixaPrincipal || null,
      historicoDoenca: dadosAnamnese.historicoDoenca || null,
      historicoClinico: dadosAnamnese.historicoClinico || null,
      historicoFamiliar: dadosAnamnese.historicoFamiliar || null,
      habitosVida: dadosAnamnese.habitosVida || null,
    };

    let resp: Response;
    if (anamnese) {
      resp = await fetch(`/api/anamnese/${anamnese.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(corpo),
      });
    } else {
      resp = await fetch("/api/anamnese", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ pacienteId: id, ...corpo }),
      });
    }

    if (resp.ok) {
      const salvo = await resp.json();
      setAnamnese(salvo);
      setDadosAnamnese({
        perfil: salvo.perfil,
        queixaPrincipal: salvo.queixaPrincipal,
        historicoDoenca: salvo.historicoDoenca,
        historicoClinico: salvo.historicoClinico,
        historicoFamiliar: salvo.historicoFamiliar,
        habitosVida: salvo.habitosVida,
      });
      setFeedbackAnamnese("sucesso");
      setEditandoAnamnese(false);
      setTimeout(() => setFeedbackAnamnese(null), 3000);
    } else {
      setFeedbackAnamnese("erro");
    }
    setSalvandoAnamnese(false);
  }

  async function aoGerarResumoIA() {
    setGerandoResumo(true);
    const headers = await obterHeadersAuth();
    const resp = await fetch(`/api/pacientes/${id}/resumo`, {
      method: "POST",
      headers,
    });
    if (resp.ok) {
      const { resumo } = await resp.json();
      setResumoIA(resumo);
    }
    setGerandoResumo(false);
  }

  async function aoCopiarResumo() {
    if (!resumoIA) return;
    await navigator.clipboard.writeText(resumoIA);
    setCopiadoResumo(true);
    setTimeout(() => setCopiadoResumo(false), 2500);
  }

  async function aoAdicionarPacote() {
    if (!novoPacote.nome.trim() || !novoPacote.valorTotal) return;
    setSalvandoPacote(true);
    const headers = await obterHeadersAuth();
    const resp = await fetch("/api/pacotes", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({
        pacienteId: id,
        nome: novoPacote.nome,
        totalSessoes: parseInt(novoPacote.totalSessoes),
        valorTotal: parseFloat(novoPacote.valorTotal),
      }),
    });
    if (resp.ok) {
      const criado = await resp.json();
      setPacotes((prev) => [criado, ...prev]);
      setNovoPacote({ nome: "", totalSessoes: "10", valorTotal: "" });
      setAdicionandoPacote(false);
    }
    setSalvandoPacote(false);
  }

  async function aoRegistrarSessaoPacote(pacote: Pacote) {
    setRegistrandoSessao(pacote.id);
    const headers = await obterHeadersAuth();
    const resp = await fetch(`/api/pacotes/${pacote.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ sessoesUsadas: pacote.sessoesUsadas + 1 }),
    });
    if (resp.ok) {
      const atualizado = await resp.json();
      setPacotes((prev) => prev.map((p) => (p.id === pacote.id ? atualizado : p)));
    }
    setRegistrandoSessao(null);
  }

  async function aoCancelarPacote(pacoteId: string) {
    if (!confirm("Cancelar este pacote?")) return;
    const headers = await obterHeadersAuth();
    const resp = await fetch(`/api/pacotes/${pacoteId}`, { method: "DELETE", headers });
    if (resp.ok) {
      setPacotes((prev) => prev.filter((p) => p.id !== pacoteId));
    }
  }

  function formatarData(iso: string | null): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("pt-BR");
  }

  if (carregando) {
    return (
      <div className="px-8 md:px-10 py-10 text-[#1E2A3A]/30 text-sm">
        Carregando...
      </div>
    );
  }

  if (!paciente) return null;

  return (
    <div className="px-8 md:px-10 py-10 max-w-3xl">
      <Link
        href="/pacientes"
        className="inline-flex items-center gap-1.5 text-sm text-[#1E2A3A]/50 hover:text-[#1E2A3A] transition-colors mb-8"
      >
        <ArrowLeft size={15} />
        Voltar para pacientes
      </Link>

      {/* Cabeçalho do paciente */}
      <div className="flex items-start justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#C9847A]/15 flex items-center justify-center flex-shrink-0">
            <span className="text-[#C9847A] text-xl font-medium">
              {paciente.nome.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <h1 className="font-display text-3xl text-[#1E2A3A] leading-tight">
              {paciente.nome}
            </h1>
            <p className="text-xs text-[#1E2A3A]/40 mt-1">
              Cadastrado em {formatarData(paciente.criadoEm)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/pacientes/${id}/editar`}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-[#D4C5C0] text-[#1E2A3A]/70 rounded-md text-sm hover:border-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-all duration-150"
          >
            <Pencil size={14} />
            Editar
          </Link>
          <button
            onClick={aoArquivar}
            disabled={arquivando}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-[#D4C5C0] text-[#1E2A3A]/50 rounded-md text-sm hover:border-red-300 hover:text-red-500 transition-all duration-150 disabled:opacity-50"
          >
            <Archive size={14} />
            Arquivar
          </button>
        </div>
      </div>

      {/* Dados do paciente */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
        <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40 mb-4">
          Informações
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoItem icone={<Phone size={15} />} label="Telefone" valor={paciente.telefone ?? "—"} />
          <InfoItem icone={<Mail size={15} />} label="Email" valor={paciente.email ?? "—"} />
          <InfoItem
            icone={<CalendarDays size={15} />}
            label="Data de nascimento"
            valor={formatarData(paciente.dataNascimento)}
          />
        </div>
        {paciente.observacoes && (
          <div className="mt-4 pt-4 border-t border-[#D4C5C0]/40">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40 mb-2">
              Observações
            </p>
            <p className="text-sm text-[#1E2A3A]/70 leading-relaxed whitespace-pre-wrap">
              {paciente.observacoes}
            </p>
          </div>
        )}
      </section>

      {/* Informações adicionais */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
            Informações adicionais
          </h2>
          {!editandoInfo && (
            <button
              onClick={() => setEditandoInfo(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md hover:border-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-all"
            >
              <Pencil size={12} />
              Editar
            </button>
          )}
        </div>

        {editandoInfo ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">Nome do contato</label>
                <input
                  type="text"
                  value={dadosEmergencia.contatoEmergenciaNome}
                  onChange={(e) =>
                    setDadosEmergencia((p) => ({ ...p, contatoEmergenciaNome: e.target.value }))
                  }
                  placeholder="Nome completo"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">Telefone de emergência</label>
                <input
                  type="tel"
                  value={dadosEmergencia.contatoEmergenciaTelefone}
                  onChange={(e) =>
                    setDadosEmergencia((p) => ({
                      ...p,
                      contatoEmergenciaTelefone: e.target.value,
                    }))
                  }
                  placeholder="(11) 99999-9999"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">Relação</label>
                <input
                  type="text"
                  value={dadosEmergencia.contatoEmergenciaRelacao}
                  onChange={(e) =>
                    setDadosEmergencia((p) => ({
                      ...p,
                      contatoEmergenciaRelacao: e.target.value,
                    }))
                  }
                  placeholder="Ex: cônjuge, mãe, filho"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">Plano de saúde</label>
                <input
                  type="text"
                  value={dadosEmergencia.planoSaude}
                  onChange={(e) =>
                    setDadosEmergencia((p) => ({ ...p, planoSaude: e.target.value }))
                  }
                  placeholder="Ex: Unimed, Bradesco Saúde"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">Valor por sessão (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={dadosEmergencia.valorSessao}
                  onChange={(e) =>
                    setDadosEmergencia((p) => ({ ...p, valorSessao: e.target.value }))
                  }
                  placeholder={`Padrão: R$ ${parseFloat(String(profissional?.valorSessaoPadrao ?? 0)).toFixed(2)}`}
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={dadosEmergencia.consentimentoGravacao}
                onChange={(e) =>
                  setDadosEmergencia((p) => ({ ...p, consentimentoGravacao: e.target.checked }))
                }
                className="w-4 h-4 accent-[#C9847A]"
              />
              <span className="text-xs text-[#1E2A3A]/70">Paciente autorizou gravação das sessões</span>
            </label>
            <div className="flex gap-2 pt-1">
              <button
                onClick={aoSalvarInfoAdicionais}
                disabled={salvandoInfo}
                className="px-4 py-1.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-xs font-medium transition-all disabled:opacity-50"
              >
                {salvandoInfo ? "Salvando..." : "Salvar"}
              </button>
              <button
                onClick={() => setEditandoInfo(false)}
                className="px-4 py-1.5 border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md text-xs hover:text-[#1E2A3A] transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoItem
                icone={<Phone size={15} />}
                label="Contato de emergência"
                valor={
                  paciente.contatoEmergenciaNome
                    ? `${paciente.contatoEmergenciaNome}${
                        paciente.contatoEmergenciaRelacao
                          ? ` (${paciente.contatoEmergenciaRelacao})`
                          : ""
                      }`
                    : "—"
                }
              />
              <InfoItem
                icone={<Phone size={15} />}
                label="Telefone de emergência"
                valor={paciente.contatoEmergenciaTelefone ?? "—"}
              />
              <InfoItem
                icone={<FileText size={15} />}
                label="Plano de saúde"
                valor={paciente.planoSaude ?? "—"}
              />
              {paciente.valorSessao != null && (
                <InfoItem
                  icone={<FileText size={15} />}
                  label="Valor por sessão"
                  valor={`R$ ${parseFloat(String(paciente.valorSessao)).toFixed(2).replace(".", ",")}`}
                />
              )}
            </div>
            <div className="mt-4 pt-4 border-t border-[#D4C5C0]/40">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#1E2A3A]/70">Gravação autorizada</p>
                  {paciente.consentimentoGravacaoDataEm && (
                    <p className="text-xs text-[#1E2A3A]/40">
                      Autorizado em {new Date(paciente.consentimentoGravacaoDataEm).toLocaleDateString("pt-BR")}
                    </p>
                  )}
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  paciente.consentimentoGravacao
                    ? "bg-[#E8F5F0] text-[#2E7D5E]"
                    : "bg-[#F5F5F5] text-[#1E2A3A]/50"
                }`}>
                  {paciente.consentimentoGravacao ? "Sim" : "Não"}
                </span>
              </div>
            </div>
          </>
        )}

        <div className="mt-4 pt-4 border-t border-[#D4C5C0]/40 flex items-center gap-3">
          <span className="text-xs text-[#1E2A3A]/40">Modelo de prontuário:</span>
          <select
            value={modeloProntuario}
            onChange={(e) => aoAlterarModeloProntuario(e.target.value)}
            className="h-8 px-2.5 text-xs border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white text-[#1E2A3A]"
          >
            <option value="DAP">DAP</option>
            <option value="BIRP">BIRP</option>
            <option value="SOAP">SOAP</option>
            <option value="livre">Livre</option>
          </select>
        </div>
      </section>

      {/* Medicamentos em uso */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
        <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40 mb-4">
          Medicamentos em uso
        </h2>

        {medicamentos.length === 0 && !adicionandoMed ? (
          <EstadoVazio mensagem="Nenhum medicamento registrado" />
        ) : (
          <div className="space-y-2 mb-3">
            {medicamentos.map((med) => (
              <div
                key={med.id}
                className="flex items-start justify-between gap-3 py-3 border-b border-[#D4C5C0]/40 last:border-0"
              >
                <div>
                  <p className="text-sm font-medium text-[#1E2A3A]">{med.nome}</p>
                  {(med.dosagem || med.frequencia) && (
                    <p className="text-xs text-[#1E2A3A]/55 mt-0.5">
                      {[med.dosagem, med.frequencia].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {med.observacoes && (
                    <p className="text-xs text-[#1E2A3A]/35 mt-0.5 italic">{med.observacoes}</p>
                  )}
                </div>
                <button
                  onClick={() => aoInativarMedicamento(med.id)}
                  className="flex-shrink-0 text-xs text-[#1E2A3A]/40 hover:text-red-500 transition-colors px-2 py-1 rounded hover:bg-red-50"
                >
                  Inativar
                </button>
              </div>
            ))}
          </div>
        )}

        {adicionandoMed ? (
          <div className="border border-[#D4C5C0] rounded-md p-4 space-y-3 bg-[#F7F4F2]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">
                  Nome <span className="text-[#C9847A]">*</span>
                </label>
                <input
                  type="text"
                  value={novoMed.nome}
                  onChange={(e) => setNovoMed((p) => ({ ...p, nome: e.target.value }))}
                  placeholder="Ex: Sertralina"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">Dosagem</label>
                <input
                  type="text"
                  value={novoMed.dosagem}
                  onChange={(e) => setNovoMed((p) => ({ ...p, dosagem: e.target.value }))}
                  placeholder="Ex: 50mg"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">Frequência</label>
                <input
                  type="text"
                  value={novoMed.frequencia}
                  onChange={(e) => setNovoMed((p) => ({ ...p, frequencia: e.target.value }))}
                  placeholder="Ex: 1x ao dia"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">Observações</label>
                <input
                  type="text"
                  value={novoMed.observacoes}
                  onChange={(e) => setNovoMed((p) => ({ ...p, observacoes: e.target.value }))}
                  placeholder="Ex: em jejum"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={aoAdicionarMedicamento}
                disabled={salvandoMed || !novoMed.nome.trim()}
                className="px-4 py-1.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-xs font-medium transition-all disabled:opacity-50"
              >
                {salvandoMed ? "Salvando..." : "Adicionar"}
              </button>
              <button
                onClick={() => {
                  setAdicionandoMed(false);
                  setNovoMed({ nome: "", dosagem: "", frequencia: "", observacoes: "" });
                }}
                className="px-4 py-1.5 border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md text-xs hover:text-[#1E2A3A] transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAdicionandoMed(true)}
            className="flex items-center gap-1.5 text-xs text-[#1E2A3A]/50 hover:text-[#C9847A] transition-colors mt-2"
          >
            <Plus size={13} />
            Adicionar medicamento
          </button>
        )}
      </section>

      {/* Anamnese */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
            Anamnese
          </h2>
          {anamnese && !editandoAnamnese && (
            <button
              onClick={() => setEditandoAnamnese(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md hover:border-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-all"
            >
              <Pencil size={12} />
              Editar
            </button>
          )}
          {editandoAnamnese && (
            <button
              onClick={() => setEditandoAnamnese(false)}
              className="text-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {!anamnese && !editandoAnamnese ? (
          <div className="flex flex-col items-start gap-3">
            <EstadoVazio mensagem="Nenhuma anamnese registrada" />
            <button
              onClick={() => setEditandoAnamnese(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#1E2A3A] hover:bg-[#2a3a4f] text-white rounded-md text-xs font-medium transition-colors"
            >
              <Plus size={13} />
              Iniciar anamnese
            </button>
          </div>
        ) : editandoAnamnese ? (
          <div className="space-y-4">
            {/* Perfil */}
            <div>
              <label className="text-xs text-[#1E2A3A]/40 block mb-1.5">Perfil</label>
              <div className="flex gap-2">
                {PERFIS_ANAMNESE.map((p) => (
                  <button
                    key={p.valor}
                    type="button"
                    onClick={() => setDadosAnamnese((prev) => ({ ...prev, perfil: p.valor }))}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      dadosAnamnese.perfil === p.valor
                        ? "bg-[#C9847A] border-[#C9847A] text-white"
                        : "border-[#D4C5C0] text-[#1E2A3A]/50 hover:border-[#C9847A] hover:text-[#C9847A]"
                    }`}
                  >
                    {p.rotulo}
                  </button>
                ))}
              </div>
            </div>

            <CampoAnamnese
              label="Queixa principal"
              valor={dadosAnamnese.queixaPrincipal ?? ""}
              onChange={(v) => setDadosAnamnese((p) => ({ ...p, queixaPrincipal: v || null }))}
              placeholder="Motivo da busca por atendimento..."
            />
            <CampoAnamnese
              label="Histórico da doença atual"
              valor={dadosAnamnese.historicoDoenca ?? ""}
              onChange={(v) => setDadosAnamnese((p) => ({ ...p, historicoDoenca: v || null }))}
              placeholder="Início dos sintomas, evolução, tratamentos anteriores..."
            />
            <CampoAnamnese
              label="Histórico clínico"
              valor={dadosAnamnese.historicoClinico ?? ""}
              onChange={(v) => setDadosAnamnese((p) => ({ ...p, historicoClinico: v || null }))}
              placeholder="Doenças preexistentes, cirurgias, alergias, medicamentos em uso..."
            />
            <CampoAnamnese
              label="Histórico familiar"
              valor={dadosAnamnese.historicoFamiliar ?? ""}
              onChange={(v) => setDadosAnamnese((p) => ({ ...p, historicoFamiliar: v || null }))}
              placeholder="Condições de saúde relevantes na família..."
            />
            <CampoAnamnese
              label="Hábitos de vida"
              valor={dadosAnamnese.habitosVida ?? ""}
              onChange={(v) => setDadosAnamnese((p) => ({ ...p, habitosVida: v || null }))}
              placeholder="Sono, alimentação, atividade física, uso de substâncias..."
            />

            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={aoSalvarAnamnese}
                disabled={salvandoAnamnese}
                className="px-4 py-2 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-xs font-medium transition-all disabled:opacity-50"
              >
                {salvandoAnamnese ? "Salvando..." : "Salvar anamnese"}
              </button>
              <button
                onClick={() => setEditandoAnamnese(false)}
                className="px-4 py-2 border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md text-xs hover:text-[#1E2A3A] transition-colors"
              >
                Cancelar
              </button>
              {feedbackAnamnese === "sucesso" && (
                <span className="text-xs text-[#2E7D5E]">Salvo com sucesso</span>
              )}
              {feedbackAnamnese === "erro" && (
                <span className="text-xs text-[#C0392B]">Erro ao salvar</span>
              )}
            </div>
          </div>
        ) : (
          anamnese && <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-[#1E2A3A]/40">Perfil:</span>
              <span className="text-xs font-medium text-[#1E2A3A] capitalize">
                {PERFIS_ANAMNESE.find((p) => p.valor === anamnese.perfil)?.rotulo ?? anamnese.perfil}
              </span>
            </div>
            {anamnese.queixaPrincipal && (
              <CampoAnamneseLeitura label="Queixa principal" valor={anamnese.queixaPrincipal} />
            )}
            {anamnese.historicoDoenca && (
              <CampoAnamneseLeitura label="Histórico da doença atual" valor={anamnese.historicoDoenca} />
            )}
            {anamnese.historicoClinico && (
              <CampoAnamneseLeitura label="Histórico clínico" valor={anamnese.historicoClinico} />
            )}
            {anamnese.historicoFamiliar && (
              <CampoAnamneseLeitura label="Histórico familiar" valor={anamnese.historicoFamiliar} />
            )}
            {anamnese.habitosVida && (
              <CampoAnamneseLeitura label="Hábitos de vida" valor={anamnese.habitosVida} />
            )}
            {!anamnese.queixaPrincipal &&
              !anamnese.historicoDoenca &&
              !anamnese.historicoClinico &&
              !anamnese.historicoFamiliar &&
              !anamnese.habitosVida && (
                <p className="text-sm text-[#1E2A3A]/35 italic">Nenhum campo preenchido ainda.</p>
              )}
          </div>
        )}
      </section>


      {/* Plano Terapêutico */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
            Plano Terapêutico
          </h2>
          {planoTerapeutico && !editandoPlano && (
            <button
              onClick={() => setEditandoPlano(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md hover:border-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-all"
            >
              <Pencil size={12} />
              Editar
            </button>
          )}
          {editandoPlano && (
            <button
              onClick={() => setEditandoPlano(false)}
              className="text-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {!planoTerapeutico && !editandoPlano ? (
          <div className="flex flex-col items-start gap-3">
            <EstadoVazio mensagem="Nenhum plano terapêutico registrado" />
            <button
              onClick={() => setEditandoPlano(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#1E2A3A] hover:bg-[#2a3a4f] text-white rounded-md text-xs font-medium transition-colors"
            >
              <Plus size={13} />
              Criar plano
            </button>
          </div>
        ) : editandoPlano ? (
          <div className="space-y-4">
            <CampoAnamnese
              label="Hipóteses diagnósticas"
              valor={dadosPlano.hipoteses}
              onChange={(v) => setDadosPlano((p) => ({ ...p, hipoteses: v }))}
              placeholder="Hipóteses clínicas em consideração..."
            />
            <CampoAnamnese
              label="Objetivos terapêuticos"
              valor={dadosPlano.objetivos}
              onChange={(v) => setDadosPlano((p) => ({ ...p, objetivos: v }))}
              placeholder="Metas a serem alcançadas no processo..."
            />
            <CampoAnamnese
              label="Abordagem"
              valor={dadosPlano.abordagem}
              onChange={(v) => setDadosPlano((p) => ({ ...p, abordagem: v }))}
              placeholder="Abordagem teórica e técnicas utilizadas..."
            />
            <CampoAnamnese
              label="Frequência"
              valor={dadosPlano.frequencia}
              onChange={(v) => setDadosPlano((p) => ({ ...p, frequencia: v }))}
              placeholder="Ex: semanal, quinzenal..."
            />
            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={aoSalvarPlano}
                disabled={salvandoPlano}
                className="px-4 py-2 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-xs font-medium transition-all disabled:opacity-50"
              >
                {salvandoPlano ? "Salvando..." : "Salvar plano"}
              </button>
              <button
                onClick={() => setEditandoPlano(false)}
                className="px-4 py-2 border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md text-xs hover:text-[#1E2A3A] transition-colors"
              >
                Cancelar
              </button>
              {feedbackPlano === "sucesso" && (
                <span className="text-xs text-[#2E7D5E]">Salvo com sucesso</span>
              )}
              {feedbackPlano === "erro" && (
                <span className="text-xs text-[#C0392B]">Erro ao salvar</span>
              )}
            </div>
          </div>
        ) : (
          planoTerapeutico && (
            <div className="space-y-4">
              {planoTerapeutico.hipoteses && (
                <CampoAnamneseLeitura label="Hipóteses diagnósticas" valor={planoTerapeutico.hipoteses} />
              )}
              {planoTerapeutico.objetivos && (
                <CampoAnamneseLeitura label="Objetivos terapêuticos" valor={planoTerapeutico.objetivos} />
              )}
              {planoTerapeutico.abordagem && (
                <CampoAnamneseLeitura label="Abordagem" valor={planoTerapeutico.abordagem} />
              )}
              {planoTerapeutico.frequencia && (
                <CampoAnamneseLeitura label="Frequência" valor={planoTerapeutico.frequencia} />
              )}
              {!planoTerapeutico.hipoteses && !planoTerapeutico.objetivos && !planoTerapeutico.abordagem && !planoTerapeutico.frequencia && (
                <p className="text-sm text-[#1E2A3A]/35 italic">Nenhum campo preenchido ainda.</p>
              )}
            </div>
          )
        )}
      </section>

      {/* Encerramento do Caso */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
            Encerramento do Caso
          </h2>
          {encerramentoCaso && !editandoEncerramento && (
            <button
              onClick={() => setEditandoEncerramento(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md hover:border-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-all"
            >
              <Pencil size={12} />
              Editar
            </button>
          )}
          {editandoEncerramento && (
            <button
              onClick={() => setEditandoEncerramento(false)}
              className="text-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {!encerramentoCaso && !editandoEncerramento ? (
          <div className="flex flex-col items-start gap-3">
            <EstadoVazio mensagem="Caso em andamento" />
            <button
              onClick={() => setEditandoEncerramento(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#1E2A3A] hover:bg-[#2a3a4f] text-white rounded-md text-xs font-medium transition-colors"
            >
              <Plus size={13} />
              Registrar encerramento
            </button>
          </div>
        ) : editandoEncerramento ? (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#1E2A3A]/50 block mb-1.5">Motivo do encerramento</label>
              <select
                value={dadosEncerramento.motivo}
                onChange={(e) => setDadosEncerramento((p) => ({ ...p, motivo: e.target.value }))}
                className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white text-[#1E2A3A]"
              >
                <option value="">Selecionar...</option>
                <option value="alta">Alta terapêutica</option>
                <option value="transferencia">Transferência</option>
                <option value="interrupcao">Interrupção</option>
                <option value="outro">Outro</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#1E2A3A]/50 block mb-1.5">Data de encerramento</label>
              <input
                type="date"
                value={dadosEncerramento.dataEncerramento}
                onChange={(e) => setDadosEncerramento((p) => ({ ...p, dataEncerramento: e.target.value }))}
                className="h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white text-[#1E2A3A]"
              />
            </div>
            <CampoAnamnese
              label="Resumo do processo"
              valor={dadosEncerramento.resumoProcesso}
              onChange={(v) => setDadosEncerramento((p) => ({ ...p, resumoProcesso: v }))}
              placeholder="Síntese da evolução do paciente ao longo do processo..."
            />
            <CampoAnamnese
              label="Evolução geral"
              valor={dadosEncerramento.evolucaoGeral}
              onChange={(v) => setDadosEncerramento((p) => ({ ...p, evolucaoGeral: v }))}
              placeholder="Progressos, mudanças observadas, objetivos alcançados..."
            />
            <CampoAnamnese
              label="Encaminhamentos"
              valor={dadosEncerramento.encaminhamentos}
              onChange={(v) => setDadosEncerramento((p) => ({ ...p, encaminhamentos: v }))}
              placeholder="Encaminhamentos realizados, orientações finais..."
            />
            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={aoSalvarEncerramento}
                disabled={salvandoEncerramento}
                className="px-4 py-2 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-xs font-medium transition-all disabled:opacity-50"
              >
                {salvandoEncerramento ? "Salvando..." : "Salvar encerramento"}
              </button>
              <button
                onClick={() => setEditandoEncerramento(false)}
                className="px-4 py-2 border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md text-xs hover:text-[#1E2A3A] transition-colors"
              >
                Cancelar
              </button>
              {feedbackEncerramento === "sucesso" && (
                <span className="text-xs text-[#2E7D5E]">Salvo com sucesso</span>
              )}
              {feedbackEncerramento === "erro" && (
                <span className="text-xs text-[#C0392B]">Erro ao salvar</span>
              )}
            </div>
          </div>
        ) : (
          encerramentoCaso && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-6">
                {encerramentoCaso.motivo && (
                  <div>
                    <p className="text-xs font-medium text-[#1E2A3A]/40 mb-1">Motivo</p>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#1E2A3A]/8 text-[#1E2A3A]/60">
                      {MOTIVOS_ENCERRAMENTO[encerramentoCaso.motivo] ?? encerramentoCaso.motivo}
                    </span>
                  </div>
                )}
                {encerramentoCaso.dataEncerramento && (
                  <div>
                    <p className="text-xs font-medium text-[#1E2A3A]/40 mb-1">Data</p>
                    <p className="text-sm text-[#1E2A3A]/80">{formatarData(encerramentoCaso.dataEncerramento)}</p>
                  </div>
                )}
              </div>
              {encerramentoCaso.resumoProcesso && (
                <CampoAnamneseLeitura label="Resumo do processo" valor={encerramentoCaso.resumoProcesso} />
              )}
              {encerramentoCaso.evolucaoGeral && (
                <CampoAnamneseLeitura label="Evolução geral" valor={encerramentoCaso.evolucaoGeral} />
              )}
              {encerramentoCaso.encaminhamentos && (
                <CampoAnamneseLeitura label="Encaminhamentos" valor={encerramentoCaso.encaminhamentos} />
              )}
            </div>
          )
        )}
      </section>

      {/* Evolução Clínica (Resumo IA) */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
            Evolução Clínica
          </h2>
          <button
            onClick={aoGerarResumoIA}
            disabled={gerandoResumo}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1E2A3A] hover:bg-[#2a3a4f] text-white rounded-md transition-colors disabled:opacity-50"
          >
            <Sparkles size={12} />
            {gerandoResumo ? "Gerando..." : resumoIA ? "Gerar novamente" : "Gerar resumo com IA"}
          </button>
        </div>

        {resumoIA ? (
          <div>
            <div className="bg-[#F7F4F2] border border-[#D4C5C0]/60 rounded-md p-4 text-sm text-[#1E2A3A]/80 leading-relaxed whitespace-pre-wrap mb-3">
              {resumoIA}
            </div>
            <button
              onClick={aoCopiarResumo}
              className="flex items-center gap-1.5 text-xs text-[#1E2A3A]/50 hover:text-[#C9847A] transition-colors"
            >
              {copiadoResumo ? (
                <>
                  <Check size={12} className="text-emerald-600" />
                  <span className="text-emerald-600">Copiado!</span>
                </>
              ) : (
                <>
                  <Copy size={12} />
                  Copiar resumo
                </>
              )}
            </button>
          </div>
        ) : (
          <EstadoVazio mensagem="Clique em 'Gerar resumo com IA' para gerar um resumo clínico baseado nos prontuários." />
        )}
      </section>

      {/* Pacotes */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
        <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40 mb-4">
          Pacotes de sessões
        </h2>

        {pacotes.length === 0 && !adicionandoPacote ? (
          <EstadoVazio mensagem="Nenhum pacote ativo" />
        ) : (
          <div className="space-y-3 mb-3">
            {pacotes.map((pacote) => {
              const percentual = Math.min(
                100,
                Math.round((pacote.sessoesUsadas / pacote.totalSessoes) * 100)
              );
              const concluido = pacote.status === "concluido";
              return (
                <div
                  key={pacote.id}
                  className="border border-[#D4C5C0]/60 rounded-md p-4"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <p className="text-sm font-medium text-[#1E2A3A]">{pacote.nome}</p>
                      <p className="text-xs text-[#1E2A3A]/50 mt-0.5">
                        {pacote.sessoesUsadas}/{pacote.totalSessoes} sessões ·{" "}
                        R$ {parseFloat(String(pacote.valorTotal)).toFixed(2).replace(".", ",")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {concluido ? (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          Concluído
                        </span>
                      ) : (
                        <button
                          onClick={() => aoRegistrarSessaoPacote(pacote)}
                          disabled={registrandoSessao === pacote.id}
                          className="px-2.5 py-1 text-xs font-medium bg-[#C9847A]/10 text-[#C9847A] border border-[#C9847A]/30 rounded-md hover:bg-[#C9847A]/20 transition-colors disabled:opacity-50"
                        >
                          {registrandoSessao === pacote.id ? "..." : "+ Sessão"}
                        </button>
                      )}
                      {!concluido && (
                        <button
                          onClick={() => aoCancelarPacote(pacote.id)}
                          className="text-[#1E2A3A]/30 hover:text-red-500 transition-colors"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="w-full bg-[#D4C5C0]/30 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all ${
                        concluido ? "bg-emerald-500" : "bg-[#C9847A]"
                      }`}
                      style={{ width: `${percentual}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {adicionandoPacote ? (
          <div className="border border-[#D4C5C0] rounded-md p-4 space-y-3 bg-[#F7F4F2]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3">
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">
                  Nome do pacote <span className="text-[#C9847A]">*</span>
                </label>
                <input
                  type="text"
                  value={novoPacote.nome}
                  onChange={(e) => setNovoPacote((p) => ({ ...p, nome: e.target.value }))}
                  placeholder="Ex: Pacote mensal"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">
                  Nº de sessões <span className="text-[#C9847A]">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  value={novoPacote.totalSessoes}
                  onChange={(e) => setNovoPacote((p) => ({ ...p, totalSessoes: e.target.value }))}
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-[#1E2A3A]/40 block mb-1">
                  Valor total (R$) <span className="text-[#C9847A]">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={novoPacote.valorTotal}
                  onChange={(e) => setNovoPacote((p) => ({ ...p, valorTotal: e.target.value }))}
                  placeholder="1500,00"
                  className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={aoAdicionarPacote}
                disabled={salvandoPacote || !novoPacote.nome.trim() || !novoPacote.valorTotal}
                className="px-4 py-1.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-xs font-medium transition-all disabled:opacity-50"
              >
                {salvandoPacote ? "Salvando..." : "Criar pacote"}
              </button>
              <button
                onClick={() => {
                  setAdicionandoPacote(false);
                  setNovoPacote({ nome: "", totalSessoes: "10", valorTotal: "" });
                }}
                className="px-4 py-1.5 border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md text-xs hover:text-[#1E2A3A] transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAdicionandoPacote(true)}
            className="flex items-center gap-1.5 text-xs text-[#1E2A3A]/50 hover:text-[#C9847A] transition-colors mt-2"
          >
            <Plus size={13} />
            Novo pacote
          </button>
        )}
      </section>

      {/* Sessões */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
            Sessões ({sessoes.length})
          </h2>
        </div>
        {sessoes.length === 0 ? (
          <EstadoVazio mensagem="Nenhuma sessão registrada ainda." />
        ) : (
          <div className="divide-y divide-[#D4C5C0]/40">
            {sessoes.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#1E2A3A]">
                    {new Date(s.dataHora).toLocaleDateString("pt-BR", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                    {" · "}
                    {new Date(s.dataHora).toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  <p className="text-xs text-[#1E2A3A]/50 mt-0.5">
                    {s.duracaoMin} min · R${" "}
                    {parseFloat(String(s.valor)).toFixed(2).replace(".", ",")}
                  </p>
                </div>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${COR_STATUS[s.status]}`}
                >
                  {ROTULO_STATUS[s.status]}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Prontuários */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
            Prontuários ({prontuarios.length})
          </h2>
        </div>
        {prontuarios.length === 0 ? (
          <EstadoVazio mensagem="Nenhum prontuário registrado ainda." />
        ) : (
          <div className="divide-y divide-[#D4C5C0]/40">
            {prontuarios.map((p) => {
              const preview = p.dados?.trim().slice(0, 80);
              return (
                <Link
                  key={p.id}
                  href={`/prontuarios/${p.sessaoId}`}
                  className="block py-3 hover:bg-[#F7F4F2] -mx-2 px-2 rounded-md transition-colors group"
                >
                  <p className="text-sm font-medium text-[#1E2A3A] group-hover:text-[#C9847A] transition-colors">
                    {new Date(p.sessao.dataHora).toLocaleDateString("pt-BR", {
                      weekday: "short",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                  {preview ? (
                    <p className="text-xs text-[#1E2A3A]/45 mt-0.5 line-clamp-1">
                      {preview}
                      {p.dados && p.dados.length > 80 ? "…" : ""}
                    </p>
                  ) : (
                    <p className="text-xs text-[#1E2A3A]/30 mt-0.5 italic">Sem conteúdo ainda</p>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function InfoItem({
  icone,
  label,
  valor,
}: {
  icone: React.ReactNode;
  label: string;
  valor: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-[#1E2A3A]/30 mt-0.5 flex-shrink-0">{icone}</span>
      <div>
        <p className="text-xs text-[#1E2A3A]/40">{label}</p>
        <p className="text-sm text-[#1E2A3A] mt-0.5">{valor}</p>
      </div>
    </div>
  );
}

function EstadoVazio({ mensagem }: { mensagem: string }) {
  return (
    <div className="flex items-center gap-2 py-4 text-[#1E2A3A]/35">
      <FileText size={15} />
      <p className="text-sm">{mensagem}</p>
    </div>
  );
}

function CampoAnamnese({
  label,
  valor,
  onChange,
  placeholder,
}: {
  label: string;
  valor: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-[#1E2A3A]/50 block">{label}</label>
      <AutoTextareaSimples valor={valor} onChange={onChange} placeholder={placeholder} />
    </div>
  );
}

function CampoAnamneseLeitura({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-[#1E2A3A]/40 mb-1">{label}</p>
      <p className="text-sm text-[#1E2A3A]/80 leading-relaxed whitespace-pre-wrap">{valor}</p>
    </div>
  );
}
