"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X, AlertCircle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { obterHeadersAuth } from "@/lib/auth-client";

type Paciente = { id: string; nome: string; valorSessao?: string | null };

type HorariosDisponiveis = {
  horarioInicio: string;
  horarioFim: string;
};

type Profissional = {
  valorSessaoPadrao: string | number;
  duracaoPadraoMin: number;
  horariosDisponiveis: HorariosDisponiveis | null;
};

export type SessaoParaEditar = {
  id: string;
  pacienteId: string;
  pacienteNome: string;
  dataHora: string;
  duracaoMin: number;
  valor: number | string;
};

const esquema = z.object({
  pacienteId: z.string().min(1, "Selecione um paciente"),
  data: z.string().min(1, "Selecione uma data"),
  hora: z.string().min(1, "Selecione um horário"),
  duracaoMin: z
    .string()
    .refine(
      (v) => !isNaN(parseInt(v)) && parseInt(v) >= 10 && parseInt(v) <= 240,
      "Entre 10 e 240 min"
    ),
  valor: z
    .string()
    .refine(
      (v) => !isNaN(parseFloat(v)) && parseFloat(v) >= 0,
      "Valor inválido"
    ),
});

type DadosForm = z.infer<typeof esquema>;

function gerarHorarios(inicio: string, fim: string): string[] {
  const [hI, mI] = inicio.split(":").map(Number);
  const fimMin = fim === "24:00" ? 1440 : parseInt(fim.split(":")[0]) * 60 + parseInt(fim.split(":")[1]);
  const horarios: string[] = [];
  let t = hI * 60 + mI;
  while (t < fimMin) {
    horarios.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
    t += 30;
  }
  return horarios;
}

const TODOS_HORARIOS = gerarHorarios("00:00", "24:00");

export function ModalAgendamento({
  aberto,
  dataInicial,
  sessaoParaEditar,
  onFechar,
  onSalvo,
}: {
  aberto: boolean;
  dataInicial?: Date;
  sessaoParaEditar?: SessaoParaEditar | null;
  onFechar: () => void;
  onSalvo: () => void;
}) {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [profissional, setProfissional] = useState<Profissional | null>(null);
  const [buscaPaciente, setBuscaPaciente] = useState("");
  const [dropdownAberto, setDropdownAberto] = useState(false);
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [recorrenciaAtiva, setRecorrenciaAtiva] = useState(false);
  const [recorrencia, setRecorrencia] = useState<"semanal" | "quinzenal" | "mensal">("semanal");
  const [quantidadeSemanas, setQuantidadeSemanas] = useState(4);
  const [datasIgnoradas, setDatasIgnoradas] = useState<string[]>([]);

  const modoEdicao = !!sessaoParaEditar;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<DadosForm>({ resolver: zodResolver(esquema) });

  useEffect(() => {
    if (!aberto) {
      setRecorrenciaAtiva(false);
      setDatasIgnoradas([]);
      return;
    }
    setBuscaPaciente("");
    setDropdownAberto(false);
    setErroServidor(null);

    async function carregarDados() {
      const headers = await obterHeadersAuth();

      const [resPacientes, resProfissional] = await Promise.all([
        fetch("/api/pacientes", { headers }),
        fetch("/api/profissionais/eu", { headers }),
      ]);

      if (resPacientes.ok) setPacientes(await resPacientes.json());

      if (resProfissional.ok) {
        const prof = await resProfissional.json();
        setProfissional(prof);

        if (sessaoParaEditar) {
          const d = new Date(sessaoParaEditar.dataHora);
          reset({
            pacienteId: sessaoParaEditar.pacienteId,
            data: d.toISOString().substring(0, 10),
            hora: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
            duracaoMin: String(sessaoParaEditar.duracaoMin),
            valor: String(parseFloat(String(sessaoParaEditar.valor)).toFixed(2)),
          });
          setBuscaPaciente(sessaoParaEditar.pacienteNome);
        } else {
          const dataStr = dataInicial
            ? dataInicial.toISOString().substring(0, 10)
            : new Date().toISOString().substring(0, 10);
          const horaStr = dataInicial
            ? `${String(dataInicial.getHours()).padStart(2, "0")}:00`
            : "";
          reset({
            pacienteId: "",
            data: dataStr,
            hora: horaStr,
            duracaoMin: String(prof.duracaoPadraoMin ?? 50),
            valor: String(parseFloat(String(prof.valorSessaoPadrao ?? "150")).toFixed(2)),
          });
        }
      }
    }
    carregarDados();
  }, [aberto, dataInicial, sessaoParaEditar, reset]);

  const hDisp = profissional?.horariosDisponiveis;
  const horariosTrabalho = hDisp
    ? new Set(gerarHorarios(hDisp.horarioInicio, hDisp.horarioFim))
    : null;

  const pacientesFiltrados = buscaPaciente
    ? pacientes.filter((p) =>
        p.nome.toLowerCase().includes(buscaPaciente.toLowerCase())
      )
    : pacientes;

  function selecionarPaciente(p: Paciente) {
    setValue("pacienteId", p.id, { shouldValidate: true });
    setBuscaPaciente(p.nome);
    setDropdownAberto(false);

    if (p.valorSessao != null && p.valorSessao !== "") {
      setValue("valor", String(parseFloat(String(p.valorSessao)).toFixed(2)));
    }
  }

  async function aoSubmeter(dados: DadosForm) {
    setCarregando(true);
    setErroServidor(null);
    setDatasIgnoradas([]);

    const authHeaders = await obterHeadersAuth();

    const dataHoraISO = new Date(`${dados.data}T${dados.hora}:00`).toISOString();
    const corpo: Record<string, unknown> = {
      pacienteId: dados.pacienteId,
      dataHora: dataHoraISO,
      duracaoMin: parseInt(dados.duracaoMin),
      valor: parseFloat(dados.valor),
    };

    if (!modoEdicao && recorrenciaAtiva) {
      corpo.recorrencia = recorrencia;
      corpo.quantidadeSemanas = quantidadeSemanas;
    }

    const url = modoEdicao ? `/api/sessoes/${sessaoParaEditar!.id}` : "/api/sessoes";
    const metodo = modoEdicao ? "PATCH" : "POST";

    const resp = await fetch(url, {
      method: metodo,
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify(corpo),
    });

    if (!resp.ok) {
      const erro = await resp.json().catch(() => ({}));
      setErroServidor(erro.erro ?? "Erro ao salvar sessão.");
      setCarregando(false);
      return;
    }

    const dadosResposta = await resp.json();

    const datasIgnoradasResposta = (dadosResposta as { datasIgnoradas?: string[] }).datasIgnoradas;
    if (recorrenciaAtiva && datasIgnoradasResposta && datasIgnoradasResposta.length > 0) {
      setDatasIgnoradas(datasIgnoradasResposta);
      onSalvo();
      setCarregando(false);
      return;
    }

    onSalvo();
    onFechar();
    setCarregando(false);
  }

  if (!aberto) return null;

  const inputClass =
    "h-10 border border-[#D4C5C0] bg-white rounded-md focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#C9847A] transition-all duration-200";
  const labelClass =
    "text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onFechar} />
      <div className="relative bg-[#F7F4F2] rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#D4C5C0]/60">
          <h2 className="font-display text-xl text-[#1E2A3A]">
            {modoEdicao ? "Editar sessão" : "Agendar sessão"}
          </h2>
          <button
            onClick={onFechar}
            className="text-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(aoSubmeter)} className="px-6 py-5 space-y-4">
          {/* Paciente — combobox */}
          <div className="space-y-1.5">
            <Label className={labelClass}>Paciente</Label>
            <input type="hidden" {...register("pacienteId")} />
            <div className="relative">
              <input
                type="text"
                placeholder="Digite o nome do paciente..."
                value={buscaPaciente}
                onChange={(e) => {
                  setBuscaPaciente(e.target.value);
                  setValue("pacienteId", "", { shouldValidate: false });
                  setDropdownAberto(true);
                }}
                onFocus={() => setDropdownAberto(true)}
                onBlur={() => setTimeout(() => setDropdownAberto(false), 150)}
                autoComplete="off"
                className={`${inputClass} w-full px-3 text-sm`}
              />
              {dropdownAberto && pacientesFiltrados.length > 0 && (
                <ul className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-[#D4C5C0] rounded-md shadow-lg max-h-48 overflow-y-auto">
                  {pacientesFiltrados.map((p) => (
                    <li
                      key={p.id}
                      onMouseDown={() => selecionarPaciente(p)}
                      className="px-3 py-2 text-sm text-[#1E2A3A] cursor-pointer hover:bg-[#F7F4F2] transition-colors"
                    >
                      {p.nome}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {errors.pacienteId && (
              <p className="text-xs text-[#C0392B] flex items-center gap-1">
                <AlertCircle size={12} />
                {errors.pacienteId.message}
              </p>
            )}
          </div>

          {/* Data e Hora */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="data" className={labelClass}>Data</Label>
              <Input id="data" type="date" className={inputClass} {...register("data")} />
              {errors.data && (
                <p className="text-xs text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={12} />
                  {errors.data.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hora" className={labelClass}>Horário</Label>
              <select
                id="hora"
                className={`${inputClass} text-sm`}
                {...register("hora")}
              >
                <option value="">—</option>
                {horariosTrabalho ? (
                  <>
                    <optgroup label="Horário de atendimento">
                      {TODOS_HORARIOS.filter((h) => horariosTrabalho.has(h)).map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Fora do horário">
                      {TODOS_HORARIOS.filter((h) => !horariosTrabalho.has(h)).map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </optgroup>
                  </>
                ) : (
                  TODOS_HORARIOS.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))
                )}
              </select>
              {errors.hora && (
                <p className="text-xs text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={12} />
                  {errors.hora.message}
                </p>
              )}
            </div>
          </div>

          {/* Duração e Valor */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="duracaoMin" className={labelClass}>Duração (min)</Label>
              <Input
                id="duracaoMin"
                type="number"
                min="10"
                max="240"
                className={inputClass}
                {...register("duracaoMin")}
              />
              {errors.duracaoMin && (
                <p className="text-xs text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={12} />
                  {errors.duracaoMin.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="valor" className={labelClass}>Valor (R$)</Label>
              <Input
                id="valor"
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                {...register("valor")}
              />
              {errors.valor && (
                <p className="text-xs text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={12} />
                  {errors.valor.message}
                </p>
              )}
            </div>
          </div>

          {/* Recorrência — apenas para novos agendamentos */}
          {!modoEdicao && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setRecorrenciaAtiva((v) => !v)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    recorrenciaAtiva ? "bg-[#C9847A]" : "bg-[#D4C5C0]"
                  }`}
                  aria-label="Ativar repetição"
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                      recorrenciaAtiva ? "translate-x-4" : "translate-x-1"
                    }`}
                  />
                </button>
                <span className={labelClass}>Repetir</span>
              </div>

              {recorrenciaAtiva && (
                <div className="grid grid-cols-2 gap-3 pl-1">
                  <div className="space-y-1.5">
                    <Label className={labelClass}>Frequência</Label>
                    <select
                      value={recorrencia}
                      onChange={(e) =>
                        setRecorrencia(e.target.value as "semanal" | "quinzenal" | "mensal")
                      }
                      className={`${inputClass} text-sm`}
                    >
                      <option value="semanal">Semanal</option>
                      <option value="quinzenal">Quinzenal</option>
                      <option value="mensal">Mensal</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className={labelClass}>
                      {recorrencia === "mensal" ? "Meses" : "Semanas"}
                    </Label>
                    <input
                      type="number"
                      min={1}
                      max={52}
                      value={quantidadeSemanas}
                      onChange={(e) =>
                        setQuantidadeSemanas(Math.min(52, Math.max(1, parseInt(e.target.value) || 1)))
                      }
                      className={`${inputClass} w-full px-3 text-sm`}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {datasIgnoradas.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-xs text-amber-800">
              <p className="font-medium mb-1">
                {datasIgnoradas.length} data(s) ignorada(s) por conflito:
              </p>
              <ul className="space-y-0.5">
                {datasIgnoradas.map((d) => (
                  <li key={d}>
                    {new Date(d).toLocaleDateString("pt-BR", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onFechar}
                className="mt-2 text-amber-700 underline text-xs"
              >
                Fechar
              </button>
            </div>
          )}

          {erroServidor && (
            <p className="text-sm text-[#C0392B] flex items-center gap-1">
              <AlertCircle size={13} />
              {erroServidor}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={carregando}
              className="flex-1 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none"
            >
              {carregando
                ? modoEdicao ? "Salvando..." : "Agendando..."
                : modoEdicao ? "Salvar alterações" : "Confirmar agendamento"}
            </button>
            <button
              type="button"
              onClick={onFechar}
              className="px-4 py-2.5 text-sm text-[#1E2A3A]/60 hover:text-[#1E2A3A] border border-[#D4C5C0] rounded-md transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
