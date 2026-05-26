"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabaseCliente } from "@/lib/supabase";

const esquemaPaciente = z.object({
  nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  telefone: z.string().optional(),
  email: z
    .string()
    .email("Email inválido")
    .optional()
    .or(z.literal("")),
  dataNascimento: z.string().optional(),
  observacoes: z.string().optional(),
});

type DadosPaciente = z.infer<typeof esquemaPaciente>;

export default function PaginaEditarPaciente() {
  const params = useParams();
  const id = params.id as string;
  const roteador = useRouter();
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DadosPaciente>({
    resolver: zodResolver(esquemaPaciente),
  });

  useEffect(() => {
    async function carregarPaciente() {
      const {
        data: { session },
      } = await supabaseCliente.auth.getSession();
      const token = session?.access_token;
      const resp = await fetch(`/api/pacientes/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (resp.ok) {
        const p = await resp.json();
        reset({
          nome: p.nome ?? "",
          telefone: p.telefone ?? "",
          email: p.email ?? "",
          dataNascimento: p.dataNascimento
            ? p.dataNascimento.substring(0, 10)
            : "",
          observacoes: p.observacoes ?? "",
        });
      } else {
        roteador.push("/pacientes");
      }
    }
    carregarPaciente();
  }, [id, reset, roteador]);

  async function aoSubmeter(dados: DadosPaciente) {
    setCarregando(true);
    setErroServidor(null);

    const {
      data: { session },
    } = await supabaseCliente.auth.getSession();
    const token = session?.access_token;

    const resposta = await fetch(`/api/pacientes/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(dados),
    });

    if (!resposta.ok) {
      setErroServidor("Erro ao salvar alterações. Tente novamente.");
      setCarregando(false);
      return;
    }

    roteador.push(`/pacientes/${id}`);
  }

  const inputClass =
    "h-10 border border-[#D4C5C0] bg-white rounded-md focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#C9847A] transition-all duration-200";

  const labelClass =
    "text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60";

  return (
    <div className="px-8 md:px-10 py-10 max-w-2xl">
      <Link
        href={`/pacientes/${id}`}
        className="inline-flex items-center gap-1.5 text-sm text-[#1E2A3A]/50 hover:text-[#1E2A3A] transition-colors mb-8"
      >
        <ArrowLeft size={15} />
        Voltar para o paciente
      </Link>

      <h1 className="font-display text-3xl text-[#1E2A3A] mb-1">Editar paciente</h1>
      <p className="text-sm text-[#1E2A3A]/50 mb-8">
        Atualize os dados do paciente.
      </p>

      <form onSubmit={handleSubmit(aoSubmeter)} className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="nome" className={labelClass}>
            Nome completo *
          </Label>
          <Input
            id="nome"
            placeholder="Nome do paciente"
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
              {...register("telefone")}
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
              {...register("dataNascimento")}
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
            {...register("email")}
          />
          {errors.email && (
            <p className="text-sm text-[#C0392B] flex items-center gap-1">
              <AlertCircle size={13} />
              {errors.email.message}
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
            className="w-full px-3 py-2.5 border border-[#D4C5C0] bg-white rounded-md text-sm text-[#1E2A3A] placeholder:text-[#1E2A3A]/30 focus:outline-none focus:border-[#C9847A] resize-none transition-colors duration-200"
            {...register("observacoes")}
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
            {carregando ? "Salvando..." : "Salvar alterações"}
          </button>
          <Link
            href={`/pacientes/${id}`}
            className="px-4 py-2.5 text-sm text-[#1E2A3A]/60 hover:text-[#1E2A3A] transition-colors"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}
