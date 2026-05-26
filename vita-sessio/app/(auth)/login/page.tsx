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
import { supabaseCliente } from "@/lib/supabase";

const esquemaLogin = z.object({
  email: z.string().email("Email inválido"),
  senha: z.string().min(8, "A senha deve ter pelo menos 8 caracteres"),
});

type DadosLogin = z.infer<typeof esquemaLogin>;

export default function PaginaLogin() {
  const roteador = useRouter();
  const [erroServidor, setErroServidor] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DadosLogin>({
    resolver: zodResolver(esquemaLogin),
  });

  async function aoSubmeter(dados: DadosLogin) {
    setCarregando(true);
    setErroServidor(null);

    const { data: loginData, error } = await supabaseCliente.auth.signInWithPassword({
      email: dados.email,
      password: dados.senha,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("email not confirmed")) {
        setErroServidor("Confirme seu email antes de entrar. Verifique sua caixa de entrada.");
      } else if (msg.includes("invalid login") || msg.includes("invalid credentials")) {
        setErroServidor("Email ou senha incorretos. Tente novamente.");
      } else {
        setErroServidor(error.message);
      }
      setCarregando(false);
      return;
    }

    const tokenAcesso = loginData.session?.access_token;
    const resposta = await fetch("/api/profissionais/eu", {
      headers: tokenAcesso ? { Authorization: `Bearer ${tokenAcesso}` } : {},
    });
    if (resposta.ok) {
      const profissional = await resposta.json();
      if (!profissional.onboardingFeito) {
        roteador.push("/onboarding");
      } else {
        roteador.push("/dashboard");
      }
    } else {
      roteador.push("/dashboard");
    }
  }

  return (
    <div className="grid md:grid-cols-2 min-h-screen">
      {/* Painel esquerdo — navy, visível apenas em desktop */}
      <div className="hidden md:flex flex-col items-center justify-center bg-[#1E2A3A] gap-6 px-16">
        <Image src="/Logo.svg" alt="Vita Sessio" width={220} height={80} unoptimized priority style={{ height: "auto" }} />
        <p className="font-display text-2xl text-[#F7F4F2] text-center leading-loose mt-2">
          Cuide de quem<br />cuida.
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
            Entrar na sua conta
          </h1>

          <form onSubmit={handleSubmit(aoSubmeter)} className="space-y-5">
            <div className="space-y-1.5">
              <Label
                htmlFor="email"
                className="text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60"
              >
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="sua@email.com"
                className="h-10 border border-[#D4C5C0] bg-white rounded-md focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#C9847A] transition-all duration-200"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-[#C0392B]">
                  <AlertCircle size={13} className="inline mr-1" />
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="senha"
                className="text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60"
              >
                Senha
              </Label>
              <Input
                id="senha"
                type="password"
                placeholder="••••••••"
                className="h-10 border border-[#D4C5C0] bg-white rounded-md focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#C9847A] transition-all duration-200"
                {...register("senha")}
              />
              {errors.senha && (
                <p className="text-sm text-[#C0392B]">
                  <AlertCircle size={13} className="inline mr-1" />
                  {errors.senha.message}
                </p>
              )}
              <div className="text-right pt-0.5">
                <Link
                  href="/esqueci-senha"
                  className="text-sm text-[#C9847A] hover:underline underline-offset-4"
                >
                  Esqueci minha senha
                </Link>
              </div>
            </div>

            {erroServidor && (
              <p className="text-sm text-[#C0392B]">
                <AlertCircle size={13} className="inline mr-1" />
                {erroServidor}
              </p>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="w-full py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none mt-2"
            >
              {carregando ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <p className="mt-8 text-sm text-[#1E2A3A]/60 text-center">
            Não tem conta?{" "}
            <Link href="/cadastro" className="text-[#C9847A] hover:underline underline-offset-4">
              Cadastre-se
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
