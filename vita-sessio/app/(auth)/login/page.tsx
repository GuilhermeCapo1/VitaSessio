"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

    const { error } = await supabaseCliente.auth.signInWithPassword({
      email: dados.email,
      password: dados.senha,
    });

    if (error) {
      setErroServidor("Email ou senha incorretos. Tente novamente.");
      setCarregando(false);
      return;
    }

    // Verificar se o onboarding foi feito
    const resposta = await fetch("/api/profissionais/eu");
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
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Vita Sessio</h1>
        <p className="text-sm text-gray-500 text-center mt-1">Gestão para psicólogas</p>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Entrar na sua conta</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(aoSubmeter)} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="sua@email.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="senha">Senha</Label>
              <Input
                id="senha"
                type="password"
                placeholder="••••••••"
                {...register("senha")}
              />
              {errors.senha && (
                <p className="text-sm text-red-500">{errors.senha.message}</p>
              )}
              <div className="text-right">
                <Link
                  href="/esqueci-senha"
                  className="text-sm text-gray-500 hover:underline"
                >
                  Esqueci minha senha
                </Link>
              </div>
            </div>

            {erroServidor && (
              <p className="text-sm text-red-500 text-center">{erroServidor}</p>
            )}

            <Button type="submit" className="w-full" disabled={carregando}>
              {carregando ? "Entrando..." : "Entrar"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="mt-6 text-sm text-gray-600">
        Não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-gray-900 hover:underline">
          Cadastre-se
        </Link>
      </p>
    </div>
  );
}
