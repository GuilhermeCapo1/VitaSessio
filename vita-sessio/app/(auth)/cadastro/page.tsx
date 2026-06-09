"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabaseCliente } from "@/lib/supabase-cliente";

const esquemaCadastro = z
  .object({
    nome: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
    crp: z
      .string()
      .regex(/^\d{2}\/\d{5,6}$/, "CRP inválido. Use o formato XX/XXXXX"),
    email: z.string().email("Email inválido"),
    senha: z.string().min(8, "A senha deve ter pelo menos 8 caracteres"),
    confirmarSenha: z.string(),
    consentimento: z.literal(true, {
      error: () => ({ message: "Você precisa aceitar os termos para continuar." }),
    }),
  })
  .refine((dados) => dados.senha === dados.confirmarSenha, {
    message: "As senhas não coincidem",
    path: ["confirmarSenha"],
  });

type DadosCadastro = z.infer<typeof esquemaCadastro>;

function aplicarMascaraCRP(valor: string): string {
  const apenasNumeros = valor.replace(/\D/g, "");
  if (apenasNumeros.length <= 2) return apenasNumeros;
  return `${apenasNumeros.slice(0, 2)}/${apenasNumeros.slice(2, 8)}`;
}

export default function PaginaCadastro() {
  const roteador = useRouter();
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<DadosCadastro>({
    resolver: zodResolver(esquemaCadastro),
  });

  function aoDigitarCRP(evento: React.ChangeEvent<HTMLInputElement>) {
    const valorMascarado = aplicarMascaraCRP(evento.target.value);
    setValue("crp", valorMascarado);
  }

  async function aoSubmeter(dados: DadosCadastro) {
    setCarregando(true);
    setErroServidor(null);

    const { error: erroAuth } = await supabaseCliente.auth.signUp({
      email: dados.email,
      password: dados.senha,
    });

    if (erroAuth) {
      const msg = erroAuth.message.toLowerCase();
      if (msg.includes("already registered") || msg.includes("already been registered")) {
        setErroServidor("Este email já está cadastrado. Tente fazer login.");
      } else if (msg.includes("signups not allowed") || msg.includes("signup is disabled")) {
        setErroServidor("Cadastro desabilitado. Entre em contato com o suporte.");
      } else {
        setErroServidor(erroAuth.message);
      }
      setCarregando(false);
      return;
    }

    const resposta = await fetch("/api/profissionais", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: dados.nome,
        crp: dados.crp,
        email: dados.email,
      }),
    });

    if (!resposta.ok) {
      setErroServidor("Erro ao salvar dados. Tente novamente.");
      setCarregando(false);
      return;
    }

    roteador.push("/onboarding");
  }

  const inputClass =
    "h-10 border border-[#D4C5C0] bg-white rounded-md focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#C9847A] transition-all duration-200";

  const labelClass =
    "text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60";

  return (
    <div className="grid md:grid-cols-2 min-h-screen">
      {/* Painel esquerdo — navy, visível apenas em desktop */}
      <div className="hidden md:flex flex-col items-center justify-center bg-[#1E2A3A] gap-6 px-16">
        <Image src="/Logo.svg" alt="Vita Sessio" width={220} height={80} unoptimized priority style={{ height: "auto" }} />
        <p className="font-display text-2xl text-[#F7F4F2] text-center leading-loose mt-2">
          Sua clínica,<br />organizada com cuidado.
        </p>
        <div className="border-t border-white/10 w-16" />
      </div>

      {/* Painel direito — formulário */}
      <div className="bg-[#F7F4F2] flex flex-col justify-center min-h-screen md:min-h-0">
        <div className="w-full max-w-md mx-auto px-8 py-14">

          {/* Logo mobile */}
          <div className="md:hidden flex justify-center mb-10">
            <Image src="/Logo.svg" alt="Vita Sessio" width={160} height={58} unoptimized priority style={{ height: "auto" }} />
          </div>

          <h1 className="font-display text-2xl text-[#1E2A3A] mb-8">
            Criar sua conta
          </h1>

          <form onSubmit={handleSubmit(aoSubmeter)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="nome" className={labelClass}>
                Nome completo
              </Label>
              <Input
                id="nome"
                placeholder="Dra. Ana Silva"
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
                placeholder="06/123456"
                maxLength={9}
                className={inputClass}
                {...register("crp")}
                onChange={aoDigitarCRP}
              />
              {errors.crp && (
                <p className="text-sm text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.crp.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className={labelClass}>
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="sua@email.com"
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
              <Label htmlFor="senha" className={labelClass}>
                Senha
              </Label>
              <Input
                id="senha"
                type="password"
                placeholder="••••••••"
                className={inputClass}
                {...register("senha")}
              />
              {errors.senha && (
                <p className="text-sm text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.senha.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmarSenha" className={labelClass}>
                Confirmar senha
              </Label>
              <Input
                id="confirmarSenha"
                type="password"
                placeholder="••••••••"
                className={inputClass}
                {...register("confirmarSenha")}
              />
              {errors.confirmarSenha && (
                <p className="text-sm text-[#C0392B] flex items-center gap-1">
                  <AlertCircle size={13} />
                  {errors.confirmarSenha.message}
                </p>
              )}
            </div>

            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="consentimento"
                className="mt-0.5 h-4 w-4 rounded border-[#D4C5C0] accent-[#C9847A] cursor-pointer"
                {...register("consentimento")}
              />
              <label htmlFor="consentimento" className="text-xs text-[#1E2A3A]/60 leading-relaxed">
                Li e concordo com os{" "}
                <a href="/termos-de-uso" target="_blank" className="underline hover:text-[#C9847A]">
                  Termos de Uso
                </a>{" "}
                e a{" "}
                <a href="/politica-de-privacidade" target="_blank" className="underline hover:text-[#C9847A]">
                  Política de Privacidade
                </a>
                , incluindo o tratamento de dados pessoais conforme a LGPD.
              </label>
            </div>
            {errors.consentimento && (
              <p className="text-sm text-[#C0392B] flex items-center gap-1">
                <AlertCircle size={13} />
                {errors.consentimento.message}
              </p>
            )}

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
              {carregando ? "Criando conta..." : "Criar conta"}
            </button>
          </form>

          <p className="mt-8 text-sm text-[#1E2A3A]/60 text-center">
            Já tem conta?{" "}
            <Link href="/login" className="text-[#C9847A] hover:underline underline-offset-4">
              Entre
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
