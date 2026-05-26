"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabaseCliente } from "@/lib/supabase";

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
    // Chamada independente do resultado — não revelar se email existe
    await supabaseCliente.auth.resetPasswordForEmail(dados.email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/nova-senha`,
    });
    setEnviado(true);
    setCarregando(false);
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Vita Sessio</h1>
        <p className="text-sm text-gray-500 text-center mt-1">Gestão para psicólogas</p>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Recuperar senha</CardTitle>
        </CardHeader>
        <CardContent>
          {enviado ? (
            <div className="text-center space-y-4">
              <p className="text-gray-700">
                Se este email estiver cadastrado, você receberá as instruções em breve.
              </p>
              <Link href="/login">
                <Button variant="outline" className="w-full">
                  Voltar para o login
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(aoSubmeter)} className="space-y-4">
              <p className="text-sm text-gray-600">
                Digite seu email e enviaremos instruções para redefinir sua senha.
              </p>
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

              <Button type="submit" className="w-full" disabled={carregando}>
                {carregando ? "Enviando..." : "Enviar instruções"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {!enviado && (
        <p className="mt-6 text-sm text-gray-600">
          Lembrou a senha?{" "}
          <Link href="/login" className="font-medium text-gray-900 hover:underline">
            Voltar para o login
          </Link>
        </p>
      )}
    </div>
  );
}
