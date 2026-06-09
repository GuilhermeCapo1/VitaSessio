"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { obterHeadersAuth } from "@/lib/auth-client";

const diasSemana = [
  { id: "segunda", label: "Seg" },
  { id: "terca", label: "Ter" },
  { id: "quarta", label: "Qua" },
  { id: "quinta", label: "Qui" },
  { id: "sexta", label: "Sex" },
  { id: "sabado", label: "Sáb" },
  { id: "domingo", label: "Dom" },
];

const ESPECIALIDADES = [
  { valor: "psicologia", rotulo: "Psicologia", registro: "CRP" },
  { valor: "fisioterapia", rotulo: "Fisioterapia", registro: "CREFITO" },
  { valor: "nutricao", rotulo: "Nutrição", registro: "CRN" },
  { valor: "fonoaudiologia", rotulo: "Fonoaudiologia", registro: "CRFa" },
  { valor: "terapia_ocupacional", rotulo: "Terapia Ocupacional", registro: "CREFTO" },
  { valor: "outro", rotulo: "Outro", registro: "Registro" },
] as const;

const ABORDAGENS = [
  { valor: "psicanalise",   rotulo: "Psicanálise / Psicodinâmica" },
  { valor: "tcc",           rotulo: "Cognitivo-Comportamental (TCC)" },
  { valor: "humanista",     rotulo: "Humanista / Centrada na Pessoa" },
  { valor: "gestalt",       rotulo: "Gestalt" },
  { valor: "sistemica",     rotulo: "Sistêmica" },
  { valor: "transpessoal",  rotulo: "Transpessoal" },
  { valor: "integrativa",   rotulo: "Integrativa / Eclética" },
] as const;

type ValorEspecialidade = (typeof ESPECIALIDADES)[number]["valor"];

const esquemaOnboarding = z.object({
  especialidade: z.enum(
    ESPECIALIDADES.map((e) => e.valor) as [ValorEspecialidade, ...ValorEspecialidade[]]
  ),
  registroProfissional: z.string().min(1, "Informe seu número de registro"),
  valorSessaoPadrao: z
    .string()
    .min(1, "Informe o valor da sessão")
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) >= 0, "Valor inválido"),
  duracaoPadraoMin: z
    .string()
    .min(1, "Informe a duração")
    .refine(
      (v) => !isNaN(parseInt(v)) && parseInt(v) >= 10 && parseInt(v) <= 240,
      "Duração deve ser entre 10 e 240 minutos"
    ),
});

type DadosOnboarding = z.infer<typeof esquemaOnboarding>;

function aplicarMascaraTelefone(valor: string): string {
  const soDigitos = valor.replace(/\D/g, "").slice(0, 11);
  if (soDigitos.length <= 2) return soDigitos.length ? `(${soDigitos}` : "";
  if (soDigitos.length <= 7) return `(${soDigitos.slice(0, 2)}) ${soDigitos.slice(2)}`;
  return `(${soDigitos.slice(0, 2)}) ${soDigitos.slice(2, 7)}-${soDigitos.slice(7)}`;
}

export default function PaginaOnboarding() {
  const roteador = useRouter();
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [telefone, setTelefone] = useState("");
  const [abordagemTeorica, setAbordagemTeorica] = useState("");
  const [diasSelecionados, setDiasSelecionados] = useState([
    "segunda",
    "terca",
    "quarta",
    "quinta",
    "sexta",
  ]);
  const [horarioInicio, setHorarioInicio] = useState("08:00");
  const [horarioFim, setHorarioFim] = useState("18:00");

  function alternarDia(dia: string) {
    setDiasSelecionados((prev) =>
      prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia]
    );
  }

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<DadosOnboarding>({
    resolver: zodResolver(esquemaOnboarding),
    defaultValues: {
      especialidade: "psicologia",
      registroProfissional: "",
      valorSessaoPadrao: "150",
      duracaoPadraoMin: "50",
    },
  });

  async function aoSubmeter(dados: DadosOnboarding) {
    setCarregando(true);
    setErroServidor(null);

    const authHeaders = await obterHeadersAuth();

    const resposta = await fetch("/api/profissionais/eu", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify({
        especialidade: dados.especialidade,
        registroProfissional: dados.registroProfissional,
        valorSessaoPadrao: parseFloat(dados.valorSessaoPadrao),
        duracaoPadraoMin: parseInt(dados.duracaoPadraoMin),
        onboardingFeito: true,
        ...(telefone && { telefone }),
        ...(abordagemTeorica && { abordagemTeorica }),
        horariosDisponiveis: {
          dias: diasSelecionados,
          horarioInicio,
          horarioFim,
        },
      }),
    });

    if (!resposta.ok) {
      setErroServidor("Erro ao salvar configurações. Tente novamente.");
      setCarregando(false);
      return;
    }

    roteador.push("/dashboard");
  }

  const inputClass =
    "h-10 border border-[#D4C5C0] bg-white rounded-md focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#C9847A] transition-all duration-200";

  const labelClass =
    "text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60";

  return (
    <div className="grid md:grid-cols-2 min-h-screen">
      {/* Painel esquerdo */}
      <div className="hidden md:flex flex-col items-center justify-center bg-[#1E2A3A] gap-6 px-16">
        <Image src="/Logo.svg" alt="Vita Sessio" width={220} height={80} unoptimized priority style={{ height: "auto" }} />
        <p className="font-display text-2xl text-[#F7F4F2] text-center leading-loose mt-2">
          Quase lá.<br />Configure sua clínica.
        </p>
        <div className="border-t border-white/10 w-16" />
      </div>

      {/* Painel direito */}
      <div className="bg-[#F7F4F2] flex flex-col justify-center min-h-screen md:min-h-0">
        <div className="w-full max-w-md mx-auto px-8 py-14">

          <div className="md:hidden flex justify-center mb-10">
            <Image src="/Logo.svg" alt="Vita Sessio" width={160} height={58} unoptimized priority style={{ height: "auto" }} />
          </div>

          <h1 className="font-display text-2xl text-[#1E2A3A] mb-2">
            Configure sua conta
          </h1>
          <p className="text-sm text-[#1E2A3A]/60 mb-8 leading-relaxed">
            Defina os padrões das suas sessões. Você pode alterar isso depois.
          </p>

          <form onSubmit={handleSubmit(aoSubmeter)} className="space-y-5">
            <div className="space-y-1.5">
              <Label className={labelClass}>Especialidade</Label>
              <select
                className="h-10 w-full border border-[#D4C5C0] bg-white rounded-md px-3 text-sm text-[#1E2A3A] focus:outline-none focus:border-[#C9847A] transition-colors"
                {...register("especialidade")}
              >
                {ESPECIALIDADES.map((e) => (
                  <option key={e.valor} value={e.valor}>
                    {e.rotulo}
                  </option>
                ))}
              </select>
              {errors.especialidade && (
                <p className="text-sm text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.especialidade.message}
                </p>
              )}
            </div>

            {watch("especialidade") === "psicologia" && (
              <div className="space-y-1.5">
                <Label className={labelClass}>Abordagem teórica</Label>
                <select
                  className="h-10 w-full border border-[#D4C5C0] bg-white rounded-md px-3 text-sm text-[#1E2A3A] focus:outline-none focus:border-[#C9847A] transition-colors"
                  value={abordagemTeorica}
                  onChange={(e) => setAbordagemTeorica(e.target.value)}
                >
                  <option value="">Sem abordagem específica</option>
                  {ABORDAGENS.map((a) => (
                    <option key={a.valor} value={a.valor}>
                      {a.rotulo}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="telefone" className={labelClass}>
                Seu WhatsApp profissional{" "}
                <span className="normal-case font-normal text-[#1E2A3A]/40">(opcional)</span>
              </Label>
              <Input
                id="telefone"
                type="tel"
                placeholder="(00) 00000-0000"
                value={telefone}
                onChange={(e) => setTelefone(aplicarMascaraTelefone(e.target.value))}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <Label className={labelClass}>
                {ESPECIALIDADES.find((e) => e.valor === watch("especialidade"))?.registro ?? "Registro"}
              </Label>
              <Input
                type="text"
                placeholder="Número de registro"
                className={inputClass}
                {...register("registroProfissional")}
              />
              {errors.registroProfissional && (
                <p className="text-sm text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.registroProfissional.message}
                </p>
              )}
            </div>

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

            <div className="space-y-3 pt-1">
              <p className={labelClass}>Dias de atendimento</p>
              <div className="flex flex-wrap gap-2">
                {diasSemana.map(({ id, label }) => {
                  const selecionado = diasSelecionados.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => alternarDia(id)}
                      className={[
                        "px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-150",
                        selecionado
                          ? "bg-[#C9847A] border-[#C9847A] text-white"
                          : "border-[#D4C5C0] text-[#1E2A3A]/50 hover:border-[#C9847A] hover:text-[#C9847A]",
                      ].join(" ")}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="horarioInicio" className={labelClass}>
                  Início
                </Label>
                <Input
                  id="horarioInicio"
                  type="time"
                  value={horarioInicio}
                  onChange={(e) => setHorarioInicio(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="horarioFim" className={labelClass}>
                  Fim
                </Label>
                <Input
                  id="horarioFim"
                  type="time"
                  value={horarioFim}
                  onChange={(e) => setHorarioFim(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            {erroServidor && (
              <p className="text-sm text-[#C0392B] flex items-center gap-1">
                <AlertCircle size={13} />
                {erroServidor}
              </p>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="w-full py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none mt-2"
            >
              {carregando ? "Salvando..." : "Começar a usar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
