"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  Copy,
  Check,
  TrendingUp,
  CircleDollarSign,
  Clock,
  Loader2,
  FileDown,
} from "lucide-react";
import { obterHeadersAuth } from "@/lib/auth-client";

/* ─── Tipos ─────────────────────────────────────────────────────────── */
type Cobranca = {
  id: string;
  status: string;
  valor: string;
  metodoPagamento: string | null;
  asaasCobrancaId: string | null;
  asaasPixQrCode: string | null;
  asaasPixQrCodeImagem: string | null;
  paidAt: string | null;
};

type Sessao = {
  id: string;
  dataHora: string;
  duracaoMin: number;
  valor: string;
  status: "agendada" | "realizada" | "cancelada" | "falta";
  paciente: { id: string; nome: string };
  cobranca: Cobranca | null;
};

type FiltroStatus = "todos" | "a_receber" | "recebido" | "cancelados";

/* ─── Helpers ────────────────────────────────────────────────────────── */
function formatarMoeda(v: string | number) {
  return parseFloat(String(v)).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function nomeMes(data: Date) {
  return data.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

function inicioDomes(data: Date) {
  return new Date(data.getFullYear(), data.getMonth(), 1);
}

function fimDomes(data: Date) {
  return new Date(data.getFullYear(), data.getMonth() + 1, 1);
}

/* ─── Modal QR Code ──────────────────────────────────────────────────── */
function ModalPix({
  cobranca,
  nomePaciente,
  onFechar,
}: {
  cobranca: Cobranca;
  nomePaciente: string;
  onFechar: () => void;
}) {
  const [copiado, setCopiado] = useState(false);

  async function copiarPix() {
    if (!cobranca.asaasPixQrCode) return;
    await navigator.clipboard.writeText(cobranca.asaasPixQrCode);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-sm p-6 relative">
        <button
          onClick={onFechar}
          className="absolute top-4 right-4 text-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-colors"
        >
          <X size={18} />
        </button>

        <h2 className="text-base font-semibold text-[#1E2A3A] mb-1">
          Cobrança PIX
        </h2>
        <p className="text-sm text-[#1E2A3A]/50 mb-5">
          {nomePaciente} · {formatarMoeda(cobranca.valor)}
        </p>

        {cobranca.asaasPixQrCodeImagem ? (
          <div className="flex justify-center mb-4">
            <img
              src={`data:image/png;base64,${cobranca.asaasPixQrCodeImagem}`}
              alt="QR Code PIX"
              className="w-52 h-52 rounded-md border border-[#D4C5C0]/60"
            />
          </div>
        ) : (
          <div className="flex items-center justify-center h-52 border border-[#D4C5C0]/60 rounded-md mb-4 text-sm text-[#1E2A3A]/30">
            QR code indisponível
          </div>
        )}

        {cobranca.asaasPixQrCode && (
          <button
            onClick={copiarPix}
            className="w-full flex items-center justify-center gap-2 py-2.5 border border-[#D4C5C0] rounded-md text-sm text-[#1E2A3A]/70 hover:border-[#C9847A] hover:text-[#C9847A] transition-colors"
          >
            {copiado ? (
              <>
                <Check size={14} className="text-emerald-600" />
                <span className="text-emerald-600">Copiado!</span>
              </>
            ) : (
              <>
                <Copy size={14} />
                Copiar código PIX
              </>
            )}
          </button>
        )}

        <p className="text-xs text-[#1E2A3A]/35 text-center mt-3">
          Vencimento em 7 dias · Pague pelo app do banco
        </p>
      </div>
    </div>
  );
}

/* ─── Badge de status de pagamento ──────────────────────────────────── */
function BadgePagamento({ sessao }: { sessao: Sessao }) {
  if (sessao.status === "cancelada" || sessao.status === "falta") {
    return (
      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">
        {sessao.status === "cancelada" ? "Cancelada" : "Falta"}
      </span>
    );
  }
  if (sessao.status === "agendada") {
    return (
      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-500">
        Agendada
      </span>
    );
  }
  if (!sessao.cobranca) {
    return (
      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-500">
        Sem cobrança
      </span>
    );
  }
  if (sessao.cobranca.status === "pago") {
    return (
      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
        Pago
      </span>
    );
  }
  if (sessao.cobranca.status === "cancelado") {
    return (
      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-500">
        Cancelado
      </span>
    );
  }
  return (
    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-600">
      Pendente
    </span>
  );
}

/* ─── Página principal ───────────────────────────────────────────────── */
export default function PaginaFinanceiro() {
  const [mes, setMes] = useState(() => inicioDomes(new Date()));
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<FiltroStatus>("todos");
  const [gerandoPix, setGerandoPix] = useState<string | null>(null);
  const [marcandoPago, setMarcandoPago] = useState<string | null>(null);
  const [baixandoReceita, setBaixandoReceita] = useState<string | null>(null);
  const [modalPix, setModalPix] = useState<{ cobranca: Cobranca; nomePaciente: string } | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);

  const obterHeaders = useCallback(async () => {
    return await obterHeadersAuth();
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroCarregamento(null);
    const headers = await obterHeaders();
    const inicio = mes.toISOString().slice(0, 10);
    const fim = fimDomes(mes).toISOString().slice(0, 10);
    try {
      const resp = await fetch(
        `/api/sessoes?inicio=${inicio}&fim=${fim}&incluirCobranca=true`,
        { headers }
      );
      if (!resp.ok) throw new Error("Falha ao carregar dados financeiros");
      setSessoes(await resp.json());
    } catch {
      setErroCarregamento("Não foi possível carregar os dados financeiros. Verifique sua conexão.");
    } finally {
      setCarregando(false);
    }
  }, [mes, obterHeaders]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function mesAnterior() {
    setMes((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  }
  function proximoMes() {
    setMes((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));
  }

  /* Derivações financeiras */
  const sessoesRealizadas = sessoes.filter((s) => s.status === "realizada");
  const totalMes = sessoesRealizadas.reduce(
    (acc, s) => acc + parseFloat(String(s.valor)),
    0
  );
  const recebido = sessoesRealizadas
    .filter((s) => s.cobranca?.status === "pago")
    .reduce((acc, s) => acc + parseFloat(String(s.valor)), 0);
  const pendente = totalMes - recebido;

  /* Filtro aplicado */
  const sessoesFiltradas = sessoes.filter((s) => {
    if (filtro === "todos") return true;
    if (filtro === "a_receber")
      return s.status === "realizada" && s.cobranca?.status !== "pago";
    if (filtro === "recebido") return s.cobranca?.status === "pago";
    if (filtro === "cancelados")
      return s.status === "cancelada" || s.status === "falta";
    return true;
  });

  async function gerarPix(sessao: Sessao) {
    setGerandoPix(sessao.id);
    setErros((e) => ({ ...e, [sessao.id]: "" }));
    try {
      const headers = await obterHeaders();
      const resp = await fetch("/api/cobrancas", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ sessaoId: sessao.id }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.erro ?? "Erro ao gerar PIX");
      setSessoes((ss) =>
        ss.map((s) => (s.id === sessao.id ? { ...s, cobranca: data } : s))
      );
      setModalPix({ cobranca: data, nomePaciente: sessao.paciente.nome });
    } catch (e) {
      setErros((err) => ({
        ...err,
        [sessao.id]: e instanceof Error ? e.message : "Erro ao gerar PIX",
      }));
    } finally {
      setGerandoPix(null);
    }
  }

  async function baixarReceita(cobrancaId: string) {
    setBaixandoReceita(cobrancaId);
    try {
      const headers = await obterHeaders();
      const resp = await fetch(`/api/cobrancas/${cobrancaId}/receita`, { headers });
      if (!resp.ok) return;
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } finally {
      setBaixandoReceita(null);
    }
  }

  async function marcarComoPago(sessao: Sessao) {
    setMarcandoPago(sessao.id);
    setErros((e) => ({ ...e, [sessao.id]: "" }));
    try {
      const headers = await obterHeaders();
      let data: Cobranca;

      if (sessao.cobranca) {
        const resp = await fetch(`/api/cobrancas/${sessao.cobranca.id}`, {
          method: "PATCH",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ status: "pago" }),
        });
        const json = await resp.json();
        if (!resp.ok) throw new Error(json.erro ?? "Erro ao atualizar");
        data = json;
      } else {
        const resp = await fetch("/api/cobrancas", {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ sessaoId: sessao.id, pago: true }),
        });
        const json = await resp.json();
        if (!resp.ok) throw new Error(json.erro ?? "Erro ao registrar pagamento");
        data = json;
      }

      setSessoes((ss) =>
        ss.map((s) => (s.id === sessao.id ? { ...s, cobranca: data } : s))
      );
    } catch (e) {
      setErros((err) => ({
        ...err,
        [sessao.id]: e instanceof Error ? e.message : "Erro",
      }));
    } finally {
      setMarcandoPago(null);
    }
  }

  return (
    <div className="px-6 md:px-10 py-10 max-w-5xl">
      {/* Cabeçalho + navegação de mês */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
        <h1 className="font-display text-3xl text-[#1E2A3A]">Financeiro</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={mesAnterior}
            className="p-1.5 rounded-md text-[#1E2A3A]/50 hover:text-[#1E2A3A] hover:bg-white border border-transparent hover:border-[#D4C5C0] transition-all"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm font-medium text-[#1E2A3A] capitalize min-w-[140px] text-center">
            {nomeMes(mes)}
          </span>
          <button
            onClick={proximoMes}
            className="p-1.5 rounded-md text-[#1E2A3A]/50 hover:text-[#1E2A3A] hover:bg-white border border-transparent hover:border-[#D4C5C0] transition-all"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white border border-[#D4C5C0]/60 rounded-xl p-4">
          <div className="mb-3 text-[#C9847A]">
            <TrendingUp size={17} />
          </div>
          <p className="text-2xl font-semibold text-[#1E2A3A] leading-none mb-1 truncate">
            {formatarMoeda(totalMes)}
          </p>
          <p className="text-xs text-[#1E2A3A]/45">Total do mês</p>
        </div>
        <div className="bg-white border border-[#D4C5C0]/60 rounded-xl p-4">
          <div className="mb-3 text-emerald-600">
            <CircleDollarSign size={17} />
          </div>
          <p className="text-2xl font-semibold text-[#1E2A3A] leading-none mb-1 truncate">
            {formatarMoeda(recebido)}
          </p>
          <p className="text-xs text-[#1E2A3A]/45">Recebido</p>
        </div>
        <div className="bg-white border border-[#D4C5C0]/60 rounded-xl p-4">
          <div className="mb-3 text-amber-500">
            <Clock size={17} />
          </div>
          <p className="text-2xl font-semibold text-[#1E2A3A] leading-none mb-1 truncate">
            {formatarMoeda(pendente)}
          </p>
          <p className="text-xs text-[#1E2A3A]/45">A receber</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-1 mb-5 bg-white border border-[#D4C5C0]/60 rounded-lg p-1 w-fit">
        {(
          [
            { valor: "todos", rotulo: "Todas" },
            { valor: "a_receber", rotulo: "A receber" },
            { valor: "recebido", rotulo: "Recebido" },
            { valor: "cancelados", rotulo: "Cancelados" },
          ] as { valor: FiltroStatus; rotulo: string }[]
        ).map(({ valor, rotulo }) => (
          <button
            key={valor}
            onClick={() => setFiltro(valor)}
            className={[
              "px-3 py-1.5 rounded-md text-xs font-medium transition-all",
              filtro === valor
                ? "bg-[#1E2A3A] text-white"
                : "text-[#1E2A3A]/55 hover:text-[#1E2A3A]",
            ].join(" ")}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {/* Lista de sessões */}
      <div className="bg-white border border-[#D4C5C0]/60 rounded-xl overflow-hidden">
        {carregando ? (
          <div className="divide-y divide-[#D4C5C0]/30">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="px-5 py-3.5 flex items-center gap-4">
                <div className="h-3 w-16 bg-[#D4C5C0]/40 rounded animate-pulse" />
                <div className="h-3 flex-1 bg-[#D4C5C0]/40 rounded animate-pulse" />
                <div className="h-3 w-20 bg-[#D4C5C0]/40 rounded animate-pulse" />
                <div className="h-5 w-16 bg-[#D4C5C0]/40 rounded-full animate-pulse" />
              </div>
            ))}
          </div>
        ) : erroCarregamento ? (
          <div className="px-5 py-10 text-center">
            <p className="text-[#C0392B] text-sm mb-3">{erroCarregamento}</p>
            <button
              onClick={carregar}
              className="text-sm text-[#C9847A] hover:underline underline-offset-4"
            >
              Tentar novamente
            </button>
          </div>
        ) : sessoesFiltradas.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[#1E2A3A]/35">
            Nenhuma sessão encontrada para este filtro.
          </div>
        ) : (
          <div className="divide-y divide-[#D4C5C0]/30">
            {sessoesFiltradas.map((sessao) => {
              const dataHora = new Date(sessao.dataHora);
              const dataStr = dataHora.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "2-digit",
              });
              const horaStr = dataHora.toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              });
              const podeAgir = sessao.status === "realizada";
              const jaPago = sessao.cobranca?.status === "pago";
              const temPix = !!(
                sessao.cobranca?.asaasPixQrCode || sessao.cobranca?.asaasPixQrCodeImagem
              );
              const carregandoEsta =
                gerandoPix === sessao.id || marcandoPago === sessao.id;
              const erroEsta = erros[sessao.id];

              return (
                <div key={sessao.id} className="px-5 py-3.5">
                  <div className="flex items-center gap-4 flex-wrap">
                    {/* Data e hora */}
                    <div className="flex items-center gap-2 min-w-[90px]">
                      <span className="text-sm text-[#1E2A3A]/50 tabular-nums font-mono">
                        {dataStr}
                      </span>
                      <span className="text-xs text-[#1E2A3A]/30">{horaStr}</span>
                    </div>

                    {/* Paciente */}
                    <p className="text-sm font-medium text-[#1E2A3A] flex-1 min-w-[120px] truncate">
                      {sessao.paciente.nome}
                    </p>

                    {/* Valor */}
                    <span className="text-sm font-medium text-[#1E2A3A] tabular-nums w-24 text-right">
                      {formatarMoeda(sessao.valor)}
                    </span>

                    {/* Badge */}
                    <div className="w-24 flex justify-end">
                      <BadgePagamento sessao={sessao} />
                    </div>

                    {/* Ações */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {podeAgir && !jaPago && (
                        <>
                          {/* Ver QR Code (se já gerou PIX) */}
                          {temPix && sessao.cobranca && (
                            <button
                              onClick={() =>
                                setModalPix({
                                  cobranca: sessao.cobranca!,
                                  nomePaciente: sessao.paciente.nome,
                                })
                              }
                              className="px-3 py-1.5 text-xs font-medium text-[#C9847A] border border-[#C9847A]/40 rounded-md hover:bg-[#FDF5F4] transition-colors"
                            >
                              Ver PIX
                            </button>
                          )}

                          {/* Gerar PIX (se não tem ainda) */}
                          {!sessao.cobranca && (
                            <button
                              onClick={() => gerarPix(sessao)}
                              disabled={carregandoEsta}
                              className="px-3 py-1.5 text-xs font-medium text-[#1E2A3A]/70 border border-[#D4C5C0] rounded-md hover:border-[#C9847A] hover:text-[#C9847A] transition-colors disabled:opacity-40"
                            >
                              {gerandoPix === sessao.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                "Gerar PIX"
                              )}
                            </button>
                          )}

                          {/* Marcar como pago */}
                          <button
                            onClick={() => marcarComoPago(sessao)}
                            disabled={carregandoEsta}
                            className="px-3 py-1.5 text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors disabled:opacity-40"
                          >
                            {marcandoPago === sessao.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              "Marcar como pago"
                            )}
                          </button>
                        </>
                      )}

                      {/* Data de pagamento + Receita PDF */}
                      {jaPago && sessao.cobranca && (
                        <div className="flex items-center gap-2">
                          {sessao.cobranca.paidAt && (
                            <span className="text-xs text-[#1E2A3A]/35">
                              {new Date(sessao.cobranca.paidAt).toLocaleDateString(
                                "pt-BR",
                                { day: "2-digit", month: "2-digit" }
                              )}
                            </span>
                          )}
                          <button
                            onClick={() => baixarReceita(sessao.cobranca!.id)}
                            disabled={baixandoReceita === sessao.cobranca.id}
                            title="Baixar Receita Saúde PDF"
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#1E2A3A]/50 border border-[#D4C5C0] rounded-md hover:border-[#C9847A] hover:text-[#C9847A] transition-colors disabled:opacity-40"
                          >
                            {baixandoReceita === sessao.cobranca.id ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <FileDown size={11} />
                            )}
                            Receita PDF
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {erroEsta && (
                    <p className="text-xs text-red-500 mt-1.5">{erroEsta}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal QR Code */}
      {modalPix && (
        <ModalPix
          cobranca={modalPix.cobranca}
          nomePaciente={modalPix.nomePaciente}
          onFechar={() => setModalPix(null)}
        />
      )}
    </div>
  );
}
