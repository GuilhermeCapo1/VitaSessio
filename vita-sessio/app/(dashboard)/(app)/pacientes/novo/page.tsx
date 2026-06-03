"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { obterHeadersAuth } from "@/lib/auth-client";

const esquemaPasso1 = z.object({
  nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  telefone: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  dataNascimento: z.string().optional(),
  observacoes: z.string().optional(),
});

const esquemaPasso2 = z.object({
  contatoEmergenciaNome: z.string().optional(),
  contatoEmergenciaTelefone: z.string().optional(),
  contatoEmergenciaRelacao: z.string().optional(),
  planoSaude: z.string().optional(),
});

const esquemaPasso3 = z.object({
  perfil: z.enum(["adulto", "adolescente", "crianca"]).default("adulto"),
  queixaPrincipal: z.string().optional(),
  historicoDoenca: z.string().optional(),
  historicoClinico: z.string().optional(),
  historicoFamiliar: z.string().optional(),
  habitosVida: z.string().optional(),
});

type DadosPasso1 = z.infer<typeof esquemaPasso1>;
type DadosPasso2 = z.infer<typeof esquemaPasso2>;
type DadosPasso3 = z.infer<typeof esquemaPasso3>;

const TITULOS_PASSOS = ["Dados básicos", "Informações adicionais", "Anamnese inicial"];

export default function PaginaNovoPaciente() {
  const roteador = useRouter();
  const [passo, setPasso] = useState(1);
  const [pacienteId, setPacienteId] = useState<string | null>(null);
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [consentimentoGravacao, setConsentimentoGravacao] = useState(false);

  const formPasso1 = useForm<DadosPasso1>({ resolver: zodResolver(esquemaPasso1) });
  const formPasso2 = useForm<DadosPasso2>({ resolver: zodResolver(esquemaPasso2) });
  const formPasso3 = useForm<DadosPasso3>({
    resolver: zodResolver(esquemaPasso3),
    defaultValues: { perfil: "adulto" },
  });

  const inputClass =
    "h-10 border border-[#D4C5C0] bg-white rounded-md focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#C9847A] transition-all duration-200";
  const labelClass =
    "text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60";
  const textareaClass =
    "w-full px-3 py-2.5 border border-[#D4C5C0] bg-white rounded-md text-sm text-[#1E2A3A] placeholder:text-[#1E2A3A]/30 focus:outline-none focus:border-[#C9847A] resize-none transition-colors duration-200";

  async function aoSubmeterPasso1(dados: DadosPasso1) {
    setCarregando(true);
    setErroServidor(null);
    const authHeaders = await obterHeadersAuth();
    const resp = await fetch("/api/pacientes", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify(dados),
    });
    if (!resp.ok) {
      setErroServidor("Erro ao cadastrar paciente. Tente novamente.");
      setCarregando(false);
      return;
    }
    const paciente: { id: string } = await resp.json();
    setPacienteId(paciente.id);
    setPasso(2);
    setCarregando(false);
  }

  async function aoSubmeterPasso2(dados: DadosPasso2) {
    setCarregando(true);
    setErroServidor(null);
    const authHeaders = await obterHeadersAuth();
    const resp = await fetch(`/api/pacientes/${pacienteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ ...dados, consentimentoGravacao }),
    });
    if (!resp.ok) {
      setErroServidor("Erro ao salvar informações adicionais. Tente novamente.");
      setCarregando(false);
      return;
    }
    setPasso(3);
    setCarregando(false);
  }

  async function aoSubmeterPasso3(dados: DadosPasso3) {
    setCarregando(true);
    setErroServidor(null);
    const temConteudo = [
      dados.queixaPrincipal,
      dados.historicoDoenca,
      dados.historicoClinico,
      dados.historicoFamiliar,
      dados.habitosVida,
    ].some(Boolean);
    if (temConteudo) {
      const authHeaders = await obterHeadersAuth();
      const resp = await fetch("/api/anamnese", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ pacienteId, ...dados }),
      });
      if (!resp.ok) {
        setErroServidor("Erro ao salvar anamnese. Tente novamente.");
        setCarregando(false);
        return;
      }
    }
    roteador.push(`/pacientes/${pacienteId}`);
  }

  return (
    <div className="px-8 md:px-10 py-10 max-w-2xl">
      <Link
        href="/pacientes"
        className="inline-flex items-center gap-1.5 text-sm text-[#1E2A3A]/50 hover:text-[#1E2A3A] transition-colors mb-8"
      >
        <ArrowLeft size={15} />
        Voltar para pacientes
      </Link>

      <h1 className="font-display text-3xl text-[#1E2A3A] mb-1">Novo paciente</h1>
      <p className="text-sm text-[#1E2A3A]/50 mb-6">
        {passo === 1 && "Preencha os dados do paciente. Apenas o nome é obrigatório."}
        {passo === 2 && "Informações adicionais de contato e plano de saúde. Todos opcionais."}
        {passo === 3 && "Anamnese inicial do paciente. Todos os campos são opcionais."}
      </p>

      {/* Indicador de progresso */}
      <div className="flex items-center gap-2 mb-8">
        {([1, 2, 3] as const).map((n) => (
          <div key={n} className="flex items-center gap-2">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                n === passo
                  ? "bg-[#C9847A] text-white"
                  : n < passo
                  ? "bg-[#2E7D5E] text-white"
                  : "bg-[#D4C5C0]/50 text-[#1E2A3A]/40"
              }`}
            >
              {n < passo ? "✓" : n}
            </div>
            <span
              className={`text-xs hidden sm:inline ${
                n === passo ? "text-[#1E2A3A] font-medium" : "text-[#1E2A3A]/40"
              }`}
            >
              {TITULOS_PASSOS[n - 1]}
            </span>
            {n < 3 && (
              <div className={`w-8 h-px ${n < passo ? "bg-[#2E7D5E]" : "bg-[#D4C5C0]"}`} />
            )}
          </div>
        ))}
      </div>

      {/* ── Passo 1 ── */}
      {passo === 1 && (
        <form onSubmit={formPasso1.handleSubmit(aoSubmeterPasso1)} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="nome" className={labelClass}>
              Nome completo *
            </Label>
            <Input
              id="nome"
              placeholder="Nome do paciente"
              className={inputClass}
              {...formPasso1.register("nome")}
            />
            {formPasso1.formState.errors.nome && (
              <p className="text-sm text-[#C0392B] flex items-center gap-1">
                <AlertCircle size={13} />
                {formPasso1.formState.errors.nome.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="telefone" className={labelClass}>
                Telefone
              </Label>
              <Input
                id="telefone"
                type="tel"
                placeholder="(11) 99999-9999"
                className={inputClass}
                {...formPasso1.register("telefone")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dataNascimento" className={labelClass}>
                Data de nascimento
              </Label>
              <Input
                id="dataNascimento"
                type="date"
                className={inputClass}
                {...formPasso1.register("dataNascimento")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className={labelClass}>
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="paciente@email.com"
              className={inputClass}
              {...formPasso1.register("email")}
            />
            {formPasso1.formState.errors.email && (
              <p className="text-sm text-[#C0392B] flex items-center gap-1">
                <AlertCircle size={13} />
                {formPasso1.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="observacoes" className={labelClass}>
              Observações iniciais
            </Label>
            <textarea
              id="observacoes"
              rows={4}
              placeholder="Queixa principal, histórico relevante..."
              className={textareaClass}
              {...formPasso1.register("observacoes")}
            />
          </div>

          {erroServidor && (
            <p className="text-sm text-[#C0392B] flex items-center gap-1">
              <AlertCircle size={13} />
              {erroServidor}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={carregando}
              className="px-6 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none"
            >
              {carregando ? "Salvando..." : "Próximo"}
            </button>
            <Link
              href="/pacientes"
              className="px-4 py-2.5 text-sm text-[#1E2A3A]/60 hover:text-[#1E2A3A] transition-colors"
            >
              Cancelar
            </Link>
          </div>
        </form>
      )}

      {/* ── Passo 2 ── */}
      {passo === 2 && (
        <form onSubmit={formPasso2.handleSubmit(aoSubmeterPasso2)} className="space-y-5">
          <div className="space-y-4">
            <p className={labelClass}>Contato de emergência</p>
            <div className="space-y-1.5">
              <Label htmlFor="contatoEmergenciaNome" className={labelClass}>
                Nome
              </Label>
              <Input
                id="contatoEmergenciaNome"
                placeholder="Nome do contato"
                className={inputClass}
                {...formPasso2.register("contatoEmergenciaNome")}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="contatoEmergenciaTelefone" className={labelClass}>
                  Telefone
                </Label>
                <Input
                  id="contatoEmergenciaTelefone"
                  type="tel"
                  placeholder="(11) 99999-9999"
                  className={inputClass}
                  {...formPasso2.register("contatoEmergenciaTelefone")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contatoEmergenciaRelacao" className={labelClass}>
                  Relação
                </Label>
                <Input
                  id="contatoEmergenciaRelacao"
                  placeholder="Mãe, pai, cônjuge..."
                  className={inputClass}
                  {...formPasso2.register("contatoEmergenciaRelacao")}
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="planoSaude" className={labelClass}>
              Plano de saúde
            </Label>
            <Input
              id="planoSaude"
              placeholder="Nome do plano de saúde"
              className={inputClass}
              {...formPasso2.register("planoSaude")}
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={consentimentoGravacao}
              onChange={(e) => setConsentimentoGravacao(e.target.checked)}
              className="w-4 h-4 accent-[#C9847A]"
            />
            <span className="text-xs text-[#1E2A3A]/70">Paciente autorizou gravação das sessões</span>
          </label>

          {erroServidor && (
            <p className="text-sm text-[#C0392B] flex items-center gap-1">
              <AlertCircle size={13} />
              {erroServidor}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => { setErroServidor(null); setPasso(1); }}
              className="px-4 py-2.5 border border-[#D4C5C0] text-[#1E2A3A]/70 hover:border-[#C9847A] hover:text-[#1E2A3A] rounded-md text-sm font-medium transition-all duration-200"
            >
              Voltar
            </button>
            <button
              type="submit"
              disabled={carregando}
              className="px-6 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none"
            >
              {carregando ? "Salvando..." : "Próximo"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => { setErroServidor(null); setPasso(3); }}
            className="text-xs text-[#1E2A3A]/40 hover:text-[#1E2A3A]/70 transition-colors"
          >
            Pular esta etapa
          </button>
        </form>
      )}

      {/* ── Passo 3 ── */}
      {passo === 3 && (
        <form onSubmit={formPasso3.handleSubmit(aoSubmeterPasso3)} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="perfil" className={labelClass}>
              Perfil
            </Label>
            <select
              id="perfil"
              className="h-10 w-full px-3 border border-[#D4C5C0] bg-white rounded-md text-sm text-[#1E2A3A] focus:outline-none focus:border-[#C9847A] transition-colors duration-200 cursor-pointer"
              {...formPasso3.register("perfil")}
            >
              <option value="adulto">Adulto</option>
              <option value="adolescente">Adolescente</option>
              <option value="crianca">Criança</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="queixaPrincipal" className={labelClass}>
              Queixa principal
            </Label>
            <textarea
              id="queixaPrincipal"
              rows={3}
              placeholder="Motivo principal da busca por atendimento..."
              className={textareaClass}
              {...formPasso3.register("queixaPrincipal")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="historicoDoenca" className={labelClass}>
              Histórico da doença
            </Label>
            <textarea
              id="historicoDoenca"
              rows={3}
              placeholder="Desenvolvimento e evolução da queixa..."
              className={textareaClass}
              {...formPasso3.register("historicoDoenca")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="historicoClinico" className={labelClass}>
              Histórico clínico
            </Label>
            <textarea
              id="historicoClinico"
              rows={3}
              placeholder="Doenças, cirurgias, medicamentos em uso..."
              className={textareaClass}
              {...formPasso3.register("historicoClinico")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="historicoFamiliar" className={labelClass}>
              Histórico familiar
            </Label>
            <textarea
              id="historicoFamiliar"
              rows={3}
              placeholder="Saúde mental e física na família..."
              className={textareaClass}
              {...formPasso3.register("historicoFamiliar")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="habitosVida" className={labelClass}>
              Hábitos de vida
            </Label>
            <textarea
              id="habitosVida"
              rows={3}
              placeholder="Sono, alimentação, atividade física, lazer..."
              className={textareaClass}
              {...formPasso3.register("habitosVida")}
            />
          </div>

          {erroServidor && (
            <p className="text-sm text-[#C0392B] flex items-center gap-1">
              <AlertCircle size={13} />
              {erroServidor}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => { setErroServidor(null); setPasso(2); }}
              className="px-4 py-2.5 border border-[#D4C5C0] text-[#1E2A3A]/70 hover:border-[#C9847A] hover:text-[#1E2A3A] rounded-md text-sm font-medium transition-all duration-200"
            >
              Voltar
            </button>
            <button
              type="submit"
              disabled={carregando}
              className="px-6 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none"
            >
              {carregando ? "Salvando..." : "Concluir"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => roteador.push(`/pacientes/${pacienteId}`)}
            className="text-xs text-[#1E2A3A]/40 hover:text-[#1E2A3A]/70 transition-colors"
          >
            Pular esta etapa
          </button>
        </form>
      )}
    </div>
  );
}
