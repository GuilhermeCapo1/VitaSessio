"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabaseCliente } from "@/lib/supabase";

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

export default function PaginaConfiguracoes() {
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<DadosConfig>({
    resolver: zodResolver(esquemaConfig),
  });

  useEffect(() => {
    async function carregarDados() {
      const {
        data: { session },
      } = await supabaseCliente.auth.getSession();
      const token = session?.access_token;
      const resp = await fetch("/api/profissionais/eu", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (resp.ok) {
        const prof = await resp.json();
        reset({
          nome: prof.nome ?? "",
          crp: prof.crp ?? "",
          telefone: prof.telefone ?? "",
          valorSessaoPadrao: String(prof.valorSessaoPadrao ?? "150"),
          duracaoPadraoMin: String(prof.duracaoPadraoMin ?? "50"),
        });
      }
    }
    carregarDados();
  }, [reset]);

  async function aoSubmeter(dados: DadosConfig) {
    setCarregando(true);
    setErroServidor(null);
    setSucesso(false);

    const {
      data: { session },
    } = await supabaseCliente.auth.getSession();
    const token = session?.access_token;

    const resposta = await fetch("/api/profissionais/eu", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        nome: dados.nome,
        crp: dados.crp,
        telefone: dados.telefone || undefined,
        valorSessaoPadrao: parseFloat(dados.valorSessaoPadrao),
        duracaoPadraoMin: parseInt(dados.duracaoPadraoMin),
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
                Telefone (opcional)
              </Label>
              <Input
                id="telefone"
                type="tel"
                placeholder="(11) 99999-9999"
                className={inputClass}
                {...register("telefone")}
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
    </div>
  );
}
