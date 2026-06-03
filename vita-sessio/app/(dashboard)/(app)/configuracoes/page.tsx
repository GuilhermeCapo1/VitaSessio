"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Calendar, Check, Download, History, Link2, Link2Off, Trash2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { obterHeadersAuth } from "@/lib/auth-client";
import type { SessaoPendenteSync } from "@/app/api/sessoes/pendentes-sync/route";

const DIAS_SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

const HORAS_INICIO = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0") + ":00");
const HORAS_FIM = [...Array.from({ length: 23 }, (_, i) => String(i + 1).padStart(2, "0") + ":00"), "24:00"];

const esquemaConfig = z.object({
  nome: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  crp: z.string().regex(/^\d{2}\/\d{5,6}$/, "CRP inválido. Use o formato XX/XXXXX"),
  telefone: z.string().optional().or(z.literal("")),
  valorSessaoPadrao: z
    .string()
    .min(1, "Informe o valor")
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) >= 0, "Valor inválido"),
  duracaoPadraoMin: z
    .string()
    .min(1, "Informe a duração")
    .refine(
      (v) => !isNaN(parseInt(v)) && parseInt(v) >= 10 && parseInt(v) <= 240,
      "Entre 10 e 240 minutos"
    ),
});

type DadosConfig = z.infer<typeof esquemaConfig>;

function aplicarMascaraCRP(valor: string): string {
  const apenasNumeros = valor.replace(/\D/g, "");
  if (apenasNumeros.length <= 2) return apenasNumeros;
  return `${apenasNumeros.slice(0, 2)}/${apenasNumeros.slice(2, 8)}`;
}

function aplicarMascaraTelefone(valor: string): string {
  const soDigitos = valor.replace(/\D/g, "").slice(0, 11);
  if (soDigitos.length <= 2) return soDigitos.length ? `(${soDigitos}` : "";
  if (soDigitos.length <= 7) return `(${soDigitos.slice(0, 2)}) ${soDigitos.slice(2)}`;
  return `(${soDigitos.slice(0, 2)}) ${soDigitos.slice(2, 7)}-${soDigitos.slice(7)}`;
}

type AuditLog = {
  id: string;
  resourceType: string;
  resourceId: string;
  action: string;
  ipAddress: string | null;
  criadoEm: string;
};

function ConteudoConfiguracoes() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [horarioInicio, setHorarioInicio] = useState("08:00");
  const [horarioFim, setHorarioFim] = useState("18:00");
  const [diasAtendimento, setDiasAtendimento] = useState<string[]>(["Seg", "Ter", "Qua", "Qui", "Sex"]);

  const [modalExclusao, setModalExclusao] = useState(false);
  const [excluindoConta, setExcluindoConta] = useState(false);
  const [contaAgendadaExclusao, setContaAgendadaExclusao] = useState<string | null>(null);
  const [modalAudit, setModalAudit] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [carregandoAudit, setCarregandoAudit] = useState(false);

  const [especialidadeProfissional, setEspecialidadeProfissional] = useState("psicologia");
  const [abordagemTeorica, setAbordagemTeorica] = useState("");
  const [googleConectado, setGoogleConectado] = useState(false);
  const [desconectandoGoogle, setDesconectandoGoogle] = useState(false);
  const [feedbackGoogle, setFeedbackGoogle] = useState<"conectado" | "erro" | null>(null);
  const [sessoesPendentes, setSessoesPendentes] = useState<SessaoPendenteSync[]>([]);
  const [carregandoPendentes, setCarregandoPendentes] = useState(false);
  const [aplicandoSync, setAplicandoSync] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<DadosConfig>({
    resolver: zodResolver(esquemaConfig),
  });

  const carregarSessoesPendentes = useCallback(async () => {
    setCarregandoPendentes(true);
    const headers = await obterHeadersAuth();
    const resp = await fetch("/api/sessoes/pendentes-sync", { headers });
    if (resp.ok) setSessoesPendentes(await resp.json());
    setCarregandoPendentes(false);
  }, []);

  useEffect(() => {
    async function carregarDados() {
      const headers = await obterHeadersAuth();
      const resp = await fetch("/api/profissionais/eu", { headers });
      if (resp.ok) {
        const prof = await resp.json();
        reset({
          nome: prof.nome ?? "",
          crp: prof.crp ?? "",
          telefone: prof.telefone ?? "",
          valorSessaoPadrao: String(prof.valorSessaoPadrao ?? "150"),
          duracaoPadraoMin: String(prof.duracaoPadraoMin ?? "50"),
        });
        if (prof.horariosDisponiveis) {
          setHorarioInicio(prof.horariosDisponiveis.horarioInicio ?? "08:00");
          setHorarioFim(prof.horariosDisponiveis.horarioFim ?? "18:00");
          setDiasAtendimento(prof.horariosDisponiveis.dias ?? ["Seg", "Ter", "Qua", "Qui", "Sex"]);
        }
        setEspecialidadeProfissional(prof.especialidade ?? "psicologia");
        setAbordagemTeorica(prof.abordagemTeorica ?? "");
        setGoogleConectado(prof.googleSyncAtivo ?? false);
        if (prof.googleSyncAtivo) carregarSessoesPendentes();
      }
    }
    carregarDados();
  }, [reset, carregarSessoesPendentes]);

  // Tratar retorno do OAuth do Google
  useEffect(() => {
    const google = searchParams.get("google");
    if (google === "conectado") {
      setGoogleConectado(true);
      setFeedbackGoogle("conectado");
      carregarSessoesPendentes();
      router.replace("/configuracoes");
      setTimeout(() => setFeedbackGoogle(null), 4000);
    } else if (google === "erro") {
      setFeedbackGoogle("erro");
      router.replace("/configuracoes");
      setTimeout(() => setFeedbackGoogle(null), 4000);
    }
  }, [searchParams, router, carregarSessoesPendentes]);

  async function exportarDados() {
    const headers = await obterHeadersAuth();
    const resp = await fetch("/api/minha-conta/exportar", { headers });
    if (!resp.ok) return;
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vitasessio-dados-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function conectarGoogle() {
    const headers = await obterHeadersAuth();
    const resp = await fetch("/api/auth/google", { headers });
    if (!resp.ok) return;
    const { url } = await resp.json() as { url: string };
    window.location.href = url;
  }

  async function desconectarGoogle() {
    setDesconectandoGoogle(true);
    const headers = await obterHeadersAuth();
    await fetch("/api/auth/google/disconnect", { method: "POST", headers });
    setGoogleConectado(false);
    setSessoesPendentes([]);
    setDesconectandoGoogle(false);
  }

  async function aoAplicarSync(sessaoId: string, novaDataHora: string) {
    setAplicandoSync(sessaoId);
    const headers = await obterHeadersAuth();
    await fetch("/api/sessoes/pendentes-sync", {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ sessaoId, acao: "aplicar", novaDataHora }),
    });
    setSessoesPendentes((prev) => prev.filter((s) => s.id !== sessaoId));
    setAplicandoSync(null);
  }

  async function aoIgnorarSync(sessaoId: string) {
    setAplicandoSync(sessaoId);
    const headers = await obterHeadersAuth();
    await fetch("/api/sessoes/pendentes-sync", {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ sessaoId, acao: "ignorar" }),
    });
    setSessoesPendentes((prev) => prev.filter((s) => s.id !== sessaoId));
    setAplicandoSync(null);
  }

  async function abrirHistoricoAcessos() {
    setModalAudit(true);
    setCarregandoAudit(true);
    const headers = await obterHeadersAuth();
    const resp = await fetch("/api/minha-conta/audit?limite=50", { headers });
    if (resp.ok) {
      const dados = await resp.json();
      setAuditLogs(dados);
    }
    setCarregandoAudit(false);
  }

  async function solicitarExclusao() {
    setExcluindoConta(true);
    const headers = await obterHeadersAuth();
    const resp = await fetch("/api/minha-conta/excluir", { method: "DELETE", headers });
    if (resp.ok) {
      const dados = await resp.json();
      setContaAgendadaExclusao(dados.agendadoParaExclusaoEm);
    }
    setExcluindoConta(false);
    setModalExclusao(false);
  }

  function toggleDia(dia: string) {
    setDiasAtendimento((prev) =>
      prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia]
    );
  }

  async function aoSubmeter(dados: DadosConfig) {
    setCarregando(true);
    setErroServidor(null);
    setSucesso(false);

    const authHeaders = await obterHeadersAuth();

    const resposta = await fetch("/api/profissionais/eu", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify({
        nome: dados.nome,
        crp: dados.crp,
        telefone: dados.telefone || undefined,
        valorSessaoPadrao: parseFloat(dados.valorSessaoPadrao),
        duracaoPadraoMin: parseInt(dados.duracaoPadraoMin),
        ...(abordagemTeorica ? { abordagemTeorica } : { abordagemTeorica: null }),
        horariosDisponiveis: {
          horarioInicio,
          horarioFim,
          dias: diasAtendimento,
        },
      }),
    });

    if (!resposta.ok) {
      setErroServidor("Erro ao salvar configurações. Tente novamente.");
      setCarregando(false);
      return;
    }

    setSucesso(true);
    setCarregando(false);
    setTimeout(() => setSucesso(false), 3000);
  }

  const inputClass =
    "h-10 border border-[#D4C5C0] bg-white rounded-md focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#C9847A] transition-all duration-200";

  const labelClass =
    "text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60";

  const selectClass =
    "h-10 w-full border border-[#D4C5C0] bg-white rounded-md px-3 text-sm text-[#1E2A3A] focus:outline-none focus:border-[#C9847A] transition-colors";

  const horasFimFiltradas = HORAS_FIM.filter((h) => h > horarioInicio);

  return (
    <div className="px-8 md:px-10 py-10 max-w-2xl">
      <h1 className="font-display text-3xl text-[#1E2A3A] leading-tight">
        Configurações
      </h1>
      <p className="text-[#1E2A3A]/50 mt-2 text-sm mb-10">
        Edite suas informações profissionais e padrões de atendimento.
      </p>

      <form onSubmit={handleSubmit(aoSubmeter)} className="space-y-8">
        <section>
          <h2 className="text-sm font-semibold text-[#1E2A3A] mb-4 pb-2 border-b border-[#D4C5C0]">
            Perfil
          </h2>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="nome" className={labelClass}>
                Nome completo
              </Label>
              <Input
                id="nome"
                type="text"
                placeholder="Seu nome completo"
                className={inputClass}
                {...register("nome")}
              />
              {errors.nome && (
                <p className="text-sm text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.nome.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="crp" className={labelClass}>
                CRP
              </Label>
              <Input
                id="crp"
                type="text"
                placeholder="00/00000"
                maxLength={9}
                className={inputClass}
                {...register("crp")}
                onChange={(e) => {
                  const mascarado = aplicarMascaraCRP(e.target.value);
                  setValue("crp", mascarado, { shouldValidate: true });
                }}
              />
              {errors.crp && (
                <p className="text-sm text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.crp.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="telefone" className={labelClass}>
                WhatsApp profissional{" "}
                <span className="normal-case font-normal text-[#1E2A3A]/40">(opcional)</span>
              </Label>
              <Input
                id="telefone"
                type="tel"
                placeholder="(00) 00000-0000"
                className={inputClass}
                {...register("telefone")}
                onChange={(e) => {
                  const mascarado = aplicarMascaraTelefone(e.target.value);
                  setValue("telefone", mascarado, { shouldValidate: false });
                }}
              />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#1E2A3A] mb-4 pb-2 border-b border-[#D4C5C0]">
            Padrões de sessão
          </h2>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="valorSessaoPadrao" className={labelClass}>
                Valor por sessão (R$)
              </Label>
              <Input
                id="valorSessaoPadrao"
                type="number"
                min="0"
                step="0.01"
                placeholder="150,00"
                className={inputClass}
                {...register("valorSessaoPadrao")}
              />
              {errors.valorSessaoPadrao && (
                <p className="text-sm text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.valorSessaoPadrao.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="duracaoPadraoMin" className={labelClass}>
                Duração padrão (minutos)
              </Label>
              <Input
                id="duracaoPadraoMin"
                type="number"
                min="10"
                max="240"
                placeholder="50"
                className={inputClass}
                {...register("duracaoPadraoMin")}
              />
              {errors.duracaoPadraoMin && (
                <p className="text-sm text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.duracaoPadraoMin.message}
                </p>
              )}
            </div>

            {especialidadeProfissional === "psicologia" && (
              <div className="space-y-1.5">
                <label className={labelClass}>Abordagem teórica</label>
                <select
                  value={abordagemTeorica}
                  onChange={(e) => setAbordagemTeorica(e.target.value)}
                  className={selectClass}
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
                <p className="text-xs text-[#1E2A3A]/45">
                  Usada por padrão na geração de prontuários com IA.
                </p>
              </div>
            )}
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#1E2A3A] mb-4 pb-2 border-b border-[#D4C5C0]">
            Horário de atendimento
          </h2>
          <p className="text-xs text-[#1E2A3A]/45 mb-4">
            Define o intervalo destacado na agenda. Sessões fora desse horário ainda podem ser agendadas.
          </p>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-1 space-y-1.5">
                <label className={labelClass}>Início</label>
                <select
                  value={horarioInicio}
                  onChange={(e) => {
                    setHorarioInicio(e.target.value);
                    if (horarioFim <= e.target.value) {
                      const proxima = HORAS_FIM.find((h) => h > e.target.value);
                      if (proxima) setHorarioFim(proxima);
                    }
                  }}
                  className={selectClass}
                >
                  {HORAS_INICIO.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1 space-y-1.5">
                <label className={labelClass}>Fim</label>
                <select
                  value={horarioFim}
                  onChange={(e) => setHorarioFim(e.target.value)}
                  className={selectClass}
                >
                  {horasFimFiltradas.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={labelClass}>Dias de atendimento</label>
              <div className="flex gap-2 flex-wrap">
                {DIAS_SEMANA.map((dia) => (
                  <button
                    key={dia}
                    type="button"
                    onClick={() => toggleDia(dia)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                      diasAtendimento.includes(dia)
                        ? "bg-[#C9847A] border-[#C9847A] text-white"
                        : "bg-white border-[#D4C5C0] text-[#1E2A3A]/60 hover:border-[#C9847A]/50"
                    }`}
                  >
                    {dia}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {erroServidor && (
          <p className="text-sm text-[#C0392B] flex items-center gap-1">
            <AlertCircle size={13} />
            {erroServidor}
          </p>
        )}

        {sucesso && (
          <p className="text-sm text-emerald-600 flex items-center gap-1">
            <Check size={13} />
            Alterações salvas com sucesso.
          </p>
        )}

        <button
          type="submit"
          disabled={carregando}
          className="px-6 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none"
        >
          {carregando ? "Salvando..." : "Salvar alterações"}
        </button>
      </form>

      {/* Google Calendar */}
      <section className="mt-12 max-w-2xl">
        <h2 className="text-sm font-semibold text-[#1E2A3A] mb-4 pb-2 border-b border-[#D4C5C0]">
          Google Calendar
        </h2>
        <p className="text-xs text-[#1E2A3A]/45 mb-4">
          Sincronize automaticamente suas sessões com o Google Calendar. Ao conectar, novas sessões serão criadas como eventos na sua agenda do Google.
        </p>

        <div className="flex items-center gap-3 mb-4">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
              googleConectado
                ? "bg-[#E8F5F0] text-[#2E7D5E]"
                : "bg-[#F5F5F5] text-[#1E2A3A]/50"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                googleConectado ? "bg-[#2E7D5E]" : "bg-[#1E2A3A]/30"
              }`}
            />
            {googleConectado ? "Conectado" : "Desconectado"}
          </span>

          {feedbackGoogle === "conectado" && (
            <span className="text-xs text-[#2E7D5E] flex items-center gap-1">
              <Check size={12} />
              Google Calendar conectado com sucesso
            </span>
          )}
          {feedbackGoogle === "erro" && (
            <span className="text-xs text-[#C0392B] flex items-center gap-1">
              <AlertCircle size={12} />
              Falha ao conectar. Tente novamente.
            </span>
          )}
        </div>

        {!googleConectado ? (
          <button
            type="button"
            onClick={conectarGoogle}
            className="flex items-center gap-2 px-4 py-2.5 border border-[#D4C5C0] rounded-md text-sm text-[#1E2A3A] hover:border-[#C9847A] transition-colors"
          >
            <Calendar size={15} />
            Conectar Google Calendar
          </button>
        ) : (
          <button
            type="button"
            onClick={desconectarGoogle}
            disabled={desconectandoGoogle}
            className="flex items-center gap-2 px-4 py-2.5 border border-red-200 rounded-md text-sm text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            <Link2Off size={15} />
            {desconectandoGoogle ? "Desconectando..." : "Desconectar"}
          </button>
        )}
      </section>

      {/* Alterações pendentes do Google Calendar */}
      {googleConectado && (
        <section className="mt-8 max-w-2xl">
          <h2 className="text-sm font-semibold text-[#1E2A3A] mb-3 pb-2 border-b border-[#D4C5C0]">
            Alterações pendentes do Google Calendar
          </h2>

          {carregandoPendentes ? (
            <p className="text-xs text-[#1E2A3A]/40">Verificando...</p>
          ) : sessoesPendentes.length === 0 ? (
            <p className="text-xs text-[#1E2A3A]/40 flex items-center gap-1.5">
              <Link2 size={13} />
              Nenhuma alteração pendente
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#1E2A3A]/50">
                As sessões abaixo foram modificadas no Google Calendar. Revise e decida o que fazer.
              </p>
              {sessoesPendentes.map((sessao) => (
                <div
                  key={sessao.id}
                  className="border border-[#D4C5C0]/60 rounded-md p-4 bg-[#FDF5F4]/50"
                >
                  <p className="text-sm font-medium text-[#1E2A3A] mb-1">
                    {sessao.paciente.nome}
                  </p>
                  <div className="text-xs text-[#1E2A3A]/60 space-y-0.5 mb-3">
                    <p>
                      <span className="text-[#1E2A3A]/40">VitaSessio: </span>
                      {new Date(sessao.dataHoraVitaSessio).toLocaleString("pt-BR", {
                        timeZone: "America/Sao_Paulo",
                      })}
                    </p>
                    <p>
                      <span className="text-[#1E2A3A]/40">Google Calendar: </span>
                      {sessao.dataHoraGoogle
                        ? new Date(sessao.dataHoraGoogle).toLocaleString("pt-BR", {
                            timeZone: "America/Sao_Paulo",
                          })
                        : "Evento não encontrado"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        sessao.dataHoraGoogle &&
                        aoAplicarSync(sessao.id, sessao.dataHoraGoogle)
                      }
                      disabled={!sessao.dataHoraGoogle || aplicandoSync === sessao.id}
                      className="px-3 py-1.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-xs font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none"
                    >
                      Aplicar alteração
                    </button>
                    <button
                      type="button"
                      onClick={() => aoIgnorarSync(sessao.id)}
                      disabled={aplicandoSync === sessao.id}
                      className="px-3 py-1.5 border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md text-xs hover:text-[#1E2A3A] transition-colors disabled:opacity-50"
                    >
                      Ignorar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="mt-12 max-w-2xl">
        <h2 className="text-sm font-semibold text-[#1E2A3A] mb-4 pb-2 border-b border-[#D4C5C0]">
          Privacidade e dados (LGPD)
        </h2>
        <p className="text-xs text-[#1E2A3A]/45 mb-5">
          Em conformidade com a Lei nº 13.709/2018, você tem o direito de acessar, exportar e solicitar a exclusão dos seus dados.
        </p>

        {contaAgendadaExclusao && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
            Exclusão agendada para {new Date(contaAgendadaExclusao).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}. Entre em contato com o suporte para cancelar.
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={exportarDados}
            className="flex items-center gap-2 px-4 py-2.5 border border-[#D4C5C0] rounded-md text-sm text-[#1E2A3A] hover:border-[#C9847A] transition-colors"
          >
            <Download size={15} />
            Exportar meus dados
          </button>

          <button
            type="button"
            onClick={abrirHistoricoAcessos}
            className="flex items-center gap-2 px-4 py-2.5 border border-[#D4C5C0] rounded-md text-sm text-[#1E2A3A] hover:border-[#C9847A] transition-colors"
          >
            <History size={15} />
            Ver histórico de acessos
          </button>

          <button
            type="button"
            onClick={() => setModalExclusao(true)}
            disabled={!!contaAgendadaExclusao}
            className="flex items-center gap-2 px-4 py-2.5 border border-red-200 rounded-md text-sm text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <Trash2 size={15} />
            Solicitar exclusão de conta
          </button>
        </div>
      </section>

      {/* Modal confirmação exclusão */}
      {modalExclusao && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-base font-semibold text-[#1E2A3A]">Solicitar exclusão de conta</h3>
              <button onClick={() => setModalExclusao(false)} className="text-[#1E2A3A]/40 hover:text-[#1E2A3A]">
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-[#1E2A3A]/70 mb-2">
              Ao confirmar, sua conta e todos os dados associados serão <strong>permanentemente excluídos em 30 dias</strong>.
            </p>
            <p className="text-sm text-[#1E2A3A]/70 mb-6">
              Durante esse prazo você pode cancelar entrando em contato com o suporte. Após o prazo, os dados não poderão ser recuperados.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setModalExclusao(false)}
                className="px-4 py-2 text-sm border border-[#D4C5C0] rounded-md text-[#1E2A3A] hover:border-[#C9847A] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={solicitarExclusao}
                disabled={excluindoConta}
                className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md disabled:opacity-50 transition-colors"
              >
                {excluindoConta ? "Solicitando..." : "Confirmar exclusão"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal histórico de acessos */}
      {modalAudit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 max-h-[80vh] flex flex-col">
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-base font-semibold text-[#1E2A3A]">Histórico de acessos</h3>
              <button onClick={() => setModalAudit(false)} className="text-[#1E2A3A]/40 hover:text-[#1E2A3A]">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto flex-1">
              {carregandoAudit ? (
                <p className="text-sm text-[#1E2A3A]/50 py-8 text-center">Carregando...</p>
              ) : auditLogs.length === 0 ? (
                <p className="text-sm text-[#1E2A3A]/50 py-8 text-center">Nenhum registro encontrado.</p>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#D4C5C0]">
                      <th className="text-left py-2 pr-4 text-[#1E2A3A]/50 font-medium">Data/hora</th>
                      <th className="text-left py-2 pr-4 text-[#1E2A3A]/50 font-medium">Ação</th>
                      <th className="text-left py-2 pr-4 text-[#1E2A3A]/50 font-medium">Recurso</th>
                      <th className="text-left py-2 text-[#1E2A3A]/50 font-medium">IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="border-b border-[#D4C5C0]/50">
                        <td className="py-2 pr-4 text-[#1E2A3A]/70">
                          {new Date(log.criadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
                        </td>
                        <td className="py-2 pr-4 text-[#1E2A3A]">{log.action}</td>
                        <td className="py-2 pr-4 text-[#1E2A3A]/70">{log.resourceType}</td>
                        <td className="py-2 text-[#1E2A3A]/50">{log.ipAddress ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaginaConfiguracoes() {
  return (
    <Suspense fallback={<div className="px-8 py-10 text-sm text-[#1E2A3A]/30">Carregando...</div>}>
      <ConteudoConfiguracoes />
    </Suspense>
  );
}
