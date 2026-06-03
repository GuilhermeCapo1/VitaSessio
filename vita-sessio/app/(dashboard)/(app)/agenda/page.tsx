"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, AlertTriangle, Play } from "lucide-react";
import { obterHeadersAuth } from "@/lib/auth-client";
import { ModalAgendamento, SessaoParaEditar } from "./ModalAgendamento";
import { ModalProntuario } from "./ModalProntuario";
import { ModalSessaoAoVivo } from "./ModalSessaoAoVivo";

type Paciente = { id: string; nome: string };

type Sessao = {
  id: string;
  dataHora: string;
  duracaoMin: number;
  valor: number;
  status: "agendada" | "realizada" | "cancelada" | "falta";
  paciente: Paciente;
  sessaoIniciada: boolean;
  tipoSessao: string | null;
  assemblyTranscriptId: string | null;
  transcricaoStatus: string | null;
};

const HORA_INICIO = 0;
const HORA_FIM = 24;
const HORAS = Array.from({ length: HORA_FIM - HORA_INICIO }, (_, i) => HORA_INICIO + i);

type HorariosDisponiveis = {
  horarioInicio: string;
  horarioFim: string;
  dias: string[];
};
const DIAS_SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

const COR_STATUS: Record<string, string> = {
  agendada: "bg-[#1E2A3A] text-white",
  realizada: "bg-[#2E7D5E] text-white",
  cancelada: "bg-[#9E9E9E] text-white",
  falta: "bg-[#C9847A] text-white",
};

function segundaFeira(data: Date): Date {
  const d = new Date(data);
  const dia = d.getDay();
  const diff = dia === 0 ? -6 : 1 - dia;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatarData(data: Date): string {
  return data.toISOString().substring(0, 10);
}

function adicionarDias(data: Date, dias: number): Date {
  const d = new Date(data);
  d.setDate(d.getDate() + dias);
  return d;
}

function deveExibirBotaoIniciar(sessao: Sessao, agora: Date): boolean {
  if (sessao.status !== "agendada") return false;
  if (sessao.sessaoIniciada) return false;
  const dataSessao = new Date(sessao.dataHora);
  const diffMin = (agora.getTime() - dataSessao.getTime()) / 60_000;
  return diffMin >= -15 && diffMin <= 15;
}

export default function PaginaAgenda() {
  const [inicioSemana, setInicioSemana] = useState<Date>(() => segundaFeira(new Date()));
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [dataModalInicial, setDataModalInicial] = useState<Date | undefined>();
  const [sessaoParaEditar, setSessaoParaEditar] = useState<SessaoParaEditar | null>(null);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState<string | null>(null);
  const [erroExclusao, setErroExclusao] = useState<Record<string, string>>({});
  const [horariosDisponiveis, setHorariosDisponiveis] = useState<HorariosDisponiveis | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [prontuarioAberto, setProntuarioAberto] = useState<{
    sessaoId: string;
    pacienteNome: string;
    dataHora: string;
  } | null>(null);
  const [sessaoAoVivo, setSessaoAoVivo] = useState<Sessao | null>(null);
  const [horaAtual, setHoraAtual] = useState(() => new Date());

  // Atualiza horaAtual a cada minuto para reavaliação dos botões "Iniciar"
  useEffect(() => {
    const interval = setInterval(() => setHoraAtual(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const sessoesEmTranscricaoRef = useRef<string[]>([]);

  // Mantém a ref sincronizada com o estado
  useEffect(() => {
    sessoesEmTranscricaoRef.current = sessoes
      .filter((s) => s.transcricaoStatus === "processando")
      .map((s) => s.id);
  }, [sessoes]);

  // Polling a cada 30s para sessões em transcrição
  useEffect(() => {
    const interval = setInterval(async () => {
      const ids = sessoesEmTranscricaoRef.current;
      if (ids.length === 0) return;

      const headers = await obterHeadersAuth();

      for (const id of ids) {
        const resp = await fetch(`/api/sessoes/${id}/transcricao-status`, { headers });
        if (!resp.ok) continue;
        const resultado: { status: string } = await resp.json();
        if (resultado.status === "concluido" || resultado.status === "erro") {
          setSessoes((prev) =>
            prev.map((s) =>
              s.id === id ? { ...s, transcricaoStatus: resultado.status } : s
            )
          );
        }
      }
    }, 30_000);

    return () => clearInterval(interval);
  }, []);

  const carregarSessoes = useCallback(async (inicio: Date) => {
    setCarregando(true);
    const headers = await obterHeadersAuth();
    const [respSessoes, respProf] = await Promise.all([
      fetch(`/api/sessoes?inicio=${formatarData(inicio)}`, { headers }),
      fetch("/api/profissionais/eu", { headers }),
    ]);
    if (respSessoes.ok) setSessoes(await respSessoes.json());
    if (respProf.ok) {
      const prof = await respProf.json();
      if (prof.horariosDisponiveis) setHorariosDisponiveis(prof.horariosDisponiveis);
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregarSessoes(inicioSemana);
  }, [inicioSemana, carregarSessoes]);

  async function alterarStatus(id: string, status: string) {
    const authHeaders = await obterHeadersAuth();
    await fetch(`/api/sessoes/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify({ status }),
    });
    setSessoes((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status: status as Sessao["status"] } : s
      )
    );
    if (status === "realizada") {
      const sessao = sessoes.find((s) => s.id === id);
      if (sessao) {
        setProntuarioAberto({
          sessaoId: id,
          pacienteNome: sessao.paciente.nome,
          dataHora: sessao.dataHora,
        });
      }
    }
  }

  async function excluirSessao(id: string) {
    const headers = await obterHeadersAuth();
    const resp = await fetch(`/api/sessoes/${id}`, {
      method: "DELETE",
      headers,
    });

    if (!resp.ok) {
      const corpo = await resp.json().catch(() => ({}));
      setErroExclusao((prev) => ({ ...prev, [id]: corpo.erro ?? "Não foi possível excluir." }));
      return;
    }

    setSessoes((prev) => prev.filter((s) => s.id !== id));
    setConfirmandoExclusao(null);
    setErroExclusao((prev) => { const n = { ...prev }; delete n[id]; return n; });
  }

  function abrirModalParaSlot(dia: Date, hora: number) {
    const d = new Date(dia);
    d.setHours(hora, 0, 0, 0);
    setDataModalInicial(d);
    setSessaoParaEditar(null);
    setModalAberto(true);
  }

  function aoSessaoEncerrada(sessaoId: string) {
    setSessoes((prev) =>
      prev.map((s) =>
        s.id === sessaoId
          ? { ...s, sessaoIniciada: true, transcricaoStatus: "processando", status: "realizada" }
          : s
      )
    );
  }

  // Auto-scroll para o início do horário de trabalho ao carregar
  useEffect(() => {
    if (!gridRef.current || !horariosDisponiveis) return;
    const [horaInicio] = horariosDisponiveis.horarioInicio.split(":").map(Number);
    const ROW_H = 72;
    const HEADER_H = 40;
    gridRef.current.scrollTop = Math.max(0, (horaInicio - 1) * ROW_H + HEADER_H);
  }, [horariosDisponiveis]);

  function foraDoHorario(hora: number): boolean {
    if (!horariosDisponiveis) return false;
    const [hIni] = horariosDisponiveis.horarioInicio.split(":").map(Number);
    const [hFim] = horariosDisponiveis.horarioFim.split(":").map(Number);
    return hora < hIni || hora >= hFim;
  }

  const diasDaSemana = DIAS_SEMANA.map((_, i) => adicionarDias(inicioSemana, i));

  function sessoesNoSlot(diaIdx: number, hora: number): Sessao[] {
    const dia = diasDaSemana[diaIdx];
    return sessoes.filter((s) => {
      const d = new Date(s.dataHora);
      return (
        d.getFullYear() === dia.getFullYear() &&
        d.getMonth() === dia.getMonth() &&
        d.getDate() === dia.getDate() &&
        d.getHours() === hora
      );
    });
  }

  const hoje = new Date();
  const mesAno = inicioSemana.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  return (
    <div className="px-4 md:px-8 py-8 flex flex-col h-full">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl text-[#1E2A3A]">Agenda</h1>
          <p className="text-sm text-[#1E2A3A]/50 capitalize">{mesAno}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center border border-[#D4C5C0] rounded-md overflow-hidden">
            <button
              onClick={() => setInicioSemana((d) => adicionarDias(d, -7))}
              className="p-2 text-[#1E2A3A]/60 hover:bg-[#F7F4F2] transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setInicioSemana(segundaFeira(new Date()))}
              className="px-3 py-1.5 text-xs font-medium text-[#1E2A3A]/70 hover:bg-[#F7F4F2] transition-colors border-x border-[#D4C5C0]"
            >
              Hoje
            </button>
            <button
              onClick={() => setInicioSemana((d) => adicionarDias(d, 7))}
              className="p-2 text-[#1E2A3A]/60 hover:bg-[#F7F4F2] transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            onClick={() => {
              setDataModalInicial(undefined);
              setSessaoParaEditar(null);
              setModalAberto(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-colors"
          >
            <Plus size={15} />
            Nova sessão
          </button>
        </div>
      </div>

      {/* Grade semanal */}
      <div ref={gridRef} className="flex-1 overflow-auto rounded-xl border border-[#D4C5C0] bg-white">
        <div
          className="grid min-w-[700px]"
          style={{
            gridTemplateColumns: "56px repeat(7, minmax(0, 1fr))",
            gridTemplateRows: `40px repeat(${HORAS.length}, minmax(72px, auto))`,
          }}
        >
          {/* Célula vazia canto superior esquerdo */}
          <div className="border-b border-r border-[#D4C5C0] bg-[#F7F4F2]" />

          {/* Cabeçalho dos dias */}
          {diasDaSemana.map((dia, i) => {
            const ehHoje =
              dia.getDate() === hoje.getDate() &&
              dia.getMonth() === hoje.getMonth() &&
              dia.getFullYear() === hoje.getFullYear();
            return (
              <div
                key={i}
                className={`border-b border-r border-[#D4C5C0] px-2 py-2 text-center ${
                  ehHoje ? "bg-[#C9847A]/10" : "bg-[#F7F4F2]"
                }`}
              >
                <p
                  className={`text-xs font-medium tracking-widest uppercase ${
                    ehHoje ? "text-[#C9847A]" : "text-[#1E2A3A]/50"
                  }`}
                >
                  {DIAS_SEMANA[i]}
                </p>
                <p
                  className={`text-base font-semibold leading-none mt-0.5 ${
                    ehHoje ? "text-[#C9847A]" : "text-[#1E2A3A]"
                  }`}
                >
                  {dia.getDate()}
                </p>
              </div>
            );
          })}

          {/* Linhas de horário */}
          {HORAS.map((hora) => (
            <div key={`row-${hora}`} className="contents">
              {/* Label de hora */}
              <div
                className={`border-b border-r border-[#D4C5C0] px-2 flex items-start pt-1.5 ${foraDoHorario(hora) ? "bg-[#F0EDE9]" : "bg-[#F7F4F2]"}`}
              >
                <span className={`text-[10px] font-medium tabular-nums ${foraDoHorario(hora) ? "text-[#1E2A3A]/25" : "text-[#1E2A3A]/40"}`}>
                  {String(hora).padStart(2, "0")}:00
                </span>
              </div>

              {/* Células de cada dia nessa hora */}
              {diasDaSemana.map((dia, diaIdx) => {
                const slotsHora = sessoesNoSlot(diaIdx, hora);
                const fora = foraDoHorario(hora);
                return (
                  <div
                    key={`${hora}-${diaIdx}`}
                    onClick={() => abrirModalParaSlot(dia, hora)}
                    className={`border-b border-r border-[#D4C5C0] p-1 cursor-pointer transition-colors relative ${fora ? "bg-[#F0EDE9]/60 hover:bg-[#EDE8E4]" : "hover:bg-[#F7F4F2]/70"}`}
                  >
                    {slotsHora.map((s) => {
                      const podeIniciar = deveExibirBotaoIniciar(s, horaAtual);
                      return (
                        <div
                          key={s.id}
                          onClick={(e) => e.stopPropagation()}
                          className={`rounded px-1.5 py-1 mb-1 text-[11px] leading-tight ${COR_STATUS[s.status]} ${podeIniciar ? "ring-1 ring-[#C9847A] ring-offset-1" : ""}`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <div className="flex items-center gap-0.5 min-w-0">
                              {s.status === "realizada" ? (
                                <Link
                                  href={`/prontuarios/${s.id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="font-medium truncate hover:underline"
                                  title="Abrir prontuário"
                                >
                                  {s.paciente.nome.split(" ")[0]}
                                </Link>
                              ) : (
                                <span className="font-medium truncate">{s.paciente.nome.split(" ")[0]}</span>
                              )}
                              {fora && (
                                <AlertTriangle size={8} className="text-amber-200 shrink-0" />
                              )}
                            </div>
                            <div className="flex gap-0.5 shrink-0">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSessaoParaEditar({
                                    id: s.id,
                                    pacienteId: s.paciente.id,
                                    pacienteNome: s.paciente.nome,
                                    dataHora: s.dataHora,
                                    duracaoMin: s.duracaoMin,
                                    valor: s.valor,
                                  });
                                  setModalAberto(true);
                                }}
                                className="opacity-70 hover:opacity-100 transition-opacity"
                                title="Editar"
                              >
                                <Pencil size={10} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmandoExclusao(s.id);
                                }}
                                className="opacity-70 hover:opacity-100 transition-opacity"
                                title="Remover"
                              >
                                <Trash2 size={10} />
                              </button>
                            </div>
                          </div>
                          <p className="opacity-75 text-[10px]">
                            {new Date(s.dataHora).toLocaleTimeString("pt-BR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            · {s.duracaoMin}min
                          </p>

                          {/* Badge de transcrição */}
                          {s.transcricaoStatus === "processando" && (
                            <span className="inline-flex items-center gap-0.5 mt-1 text-[9px] bg-white/20 rounded px-1 py-0.5 animate-pulse">
                              Transcrevendo...
                            </span>
                          )}
                          {s.transcricaoStatus === "concluido" && (
                            <Link
                              href={`/prontuarios/${s.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-0.5 mt-1 text-[9px] bg-white/25 hover:bg-white/40 rounded px-1 py-0.5 transition-colors"
                            >
                              Transcrição pronta ✓
                            </Link>
                          )}
                          {s.transcricaoStatus === "erro" && (
                            <span className="inline-flex items-center gap-0.5 mt-1 text-[9px] bg-red-500/30 rounded px-1 py-0.5">
                              Erro na transcrição
                            </span>
                          )}

                          {confirmandoExclusao === s.id ? (
                            <div className="mt-1">
                              {erroExclusao[s.id] ? (
                                <p className="text-[9px] opacity-90 leading-tight mb-1">
                                  {erroExclusao[s.id]}
                                </p>
                              ) : (
                                <div className="flex items-center gap-1 mb-0.5">
                                  <span className="text-[9px] opacity-90">Remover?</span>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); excluirSessao(s.id); }}
                                    className="text-[9px] bg-white/30 hover:bg-white/50 rounded px-1 py-0.5"
                                  >
                                    Sim
                                  </button>
                                </div>
                              )}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmandoExclusao(null);
                                  setErroExclusao((prev) => { const n = { ...prev }; delete n[s.id]; return n; });
                                }}
                                className="text-[9px] bg-white/20 hover:bg-white/40 rounded px-1 py-0.5"
                              >
                                Fechar
                              </button>
                            </div>
                          ) : (
                            <>
                              {/* Botão Iniciar sessão */}
                              {podeIniciar && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSessaoAoVivo(s);
                                  }}
                                  className="mt-1 w-full flex items-center justify-center gap-0.5 text-[9px] bg-[#C9847A] hover:bg-[#B5706A] text-white rounded px-1 py-0.5 font-medium transition-colors"
                                >
                                  <Play size={7} />
                                  Iniciar sessão
                                </button>
                              )}

                              {!podeIniciar && (
                                <select
                                  value={s.status}
                                  onChange={(e) => alterarStatus(s.id, e.target.value)}
                                  className="mt-1 w-full text-[10px] bg-white/20 border border-white/30 rounded px-0.5 py-0.5 text-white cursor-pointer"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <option value="agendada" className="text-[#1E2A3A]">Agendada</option>
                                  <option value="realizada" className="text-[#1E2A3A]">Realizada</option>
                                  <option value="cancelada" className="text-[#1E2A3A]">Cancelada</option>
                                  <option value="falta" className="text-[#1E2A3A]">Falta</option>
                                </select>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {carregando && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60">
            <p className="text-sm text-[#1E2A3A]/50">Carregando...</p>
          </div>
        )}
      </div>

      {/* Legenda */}
      <div className="flex items-center gap-4 mt-3 flex-wrap">
        {Object.entries(COR_STATUS).map(([status, cor]) => (
          <div key={status} className="flex items-center gap-1.5">
            <div className={`w-2.5 h-2.5 rounded-sm ${cor}`} />
            <span className="text-xs text-[#1E2A3A]/50 capitalize">{status}</span>
          </div>
        ))}
      </div>

      {prontuarioAberto && (
        <ModalProntuario
          aberto={!!prontuarioAberto}
          sessaoId={prontuarioAberto.sessaoId}
          pacienteNome={prontuarioAberto.pacienteNome}
          dataHora={prontuarioAberto.dataHora}
          onFechar={() => setProntuarioAberto(null)}
        />
      )}

      <ModalAgendamento
        aberto={modalAberto}
        dataInicial={dataModalInicial}
        sessaoParaEditar={sessaoParaEditar}
        onFechar={() => { setModalAberto(false); setSessaoParaEditar(null); }}
        onSalvo={() => carregarSessoes(inicioSemana)}
      />

      {sessaoAoVivo && (
        <ModalSessaoAoVivo
          sessao={sessaoAoVivo}
          onFechar={() => setSessaoAoVivo(null)}
          onSessaoEncerrada={aoSessaoEncerrada}
        />
      )}
    </div>
  );
}
