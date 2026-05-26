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

const esquemaCadastro = z
  .object({
    nome: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
    crp: z
      .string()
      .regex(/^\d{2}\/\d{5,6}$/, "CRP inválido. Use o formato XX/XXXXX"),
    email: z.string().email("Email inválido"),
    senha: z.string().min(8, "A senha deve ter pelo menos 8 caracteres"),
    confirmarSenha: z.string(),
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
      setErroServidor("Erro ao criar conta. Verifique os dados e tente novamente.");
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

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Vita Sessio</h1>
        <p className="text-sm text-gray-500 text-center mt-1">Gestão para psicólogas</p>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Criar sua conta</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(aoSubmeter)} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="nome">Nome completo</Label>
              <Input id="nome" placeholder="Dra. Ana Silva" {...register("nome")} />
              {errors.nome && (
                <p className="text-sm text-red-500">{errors.nome.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="crp">CRP</Label>
              <Input
                id="crp"
                placeholder="06/123456"
                maxLength={9}
                {...register("crp")}
                onChange={aoDigitarCRP}
              />
              {errors.crp && (
                <p className="text-sm text-red-500">{errors.crp.message}</p>
              )}
            </div>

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
            </div>

            <div className="space-y-1">
              <Label htmlFor="confirmarSenha">Confirmar senha</Label>
              <Input
                id="confirmarSenha"
                type="password"
                placeholder="••••••••"
                {...register("confirmarSenha")}
              />
              {errors.confirmarSenha && (
                <p className="text-sm text-red-500">{errors.confirmarSenha.message}</p>
              )}
            </div>

            {erroServidor && (
              <p className="text-sm text-red-500 text-center">{erroServidor}</p>
            )}

            <Button type="submit" className="w-full" disabled={carregando}>
              {carregando ? "Criando conta..." : "Criar conta"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="mt-6 text-sm text-gray-600">
        Já tem conta?{" "}
        <Link href="/login" className="font-medium text-gray-900 hover:underline">
          Entre
        </Link>
      </p>
    </div>
  );
}
