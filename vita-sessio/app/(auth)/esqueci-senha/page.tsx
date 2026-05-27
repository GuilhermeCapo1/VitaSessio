"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabaseCliente } from "@/lib/supabase-cliente";

const esquemaEsqueciSenha = z.object({
  email: z.string().email("Email inválido"),
});

type DadosEsqueciSenha = z.infer<typeof esquemaEsqueciSenha>;

export default function PaginaEsqueciSenha() {
  const [enviado, setEnviado] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DadosEsqueciSenha>({
    resolver: zodResolver(esquemaEsqueciSenha),
  });

  async function aoSubmeter(dados: DadosEsqueciSenha) {
    setCarregando(true);
    await supabaseCliente.auth.resetPasswordForEmail(dados.email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/nova-senha`,
    });
    setEnviado(true);
    setCarregando(false);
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

          <h1 className="font-display text-2xl text-[#1E2A3A] mb-2">
            Recuperar senha
          </h1>

          {enviado ? (
            <div className="space-y-6 mt-6">
              <p className="text-[#1E2A3A]/70 text-sm leading-relaxed">
                Se este email estiver cadastrado, você receberá as instruções em breve.
              </p>
              <Link
                href="/login"
                className="block w-full py-2.5 text-center border border-[#C9847A] text-[#C9847A] rounded-md text-sm font-medium hover:bg-[#C9847A]/5 transition-all duration-200"
              >
                Voltar para o login
              </Link>
            </div>
          ) : (
            <>
              <p className="text-sm text-[#1E2A3A]/60 mb-8 leading-relaxed">
                Digite seu email e enviaremos instruções para redefinir sua senha.
              </p>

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

                <button
                  type="submit"
                  disabled={carregando}
                  className="w-full py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none"
                >
                  {carregando ? "Enviando..." : "Enviar instruções"}
                </button>
              </form>

              <p className="mt-8 text-sm text-[#1E2A3A]/60 text-center">
                Lembrou a senha?{" "}
                <Link href="/login" className="text-[#C9847A] hover:underline underline-offset-4">
                  Voltar para o login
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
