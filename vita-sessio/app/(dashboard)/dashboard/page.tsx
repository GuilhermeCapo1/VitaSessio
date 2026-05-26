"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseCliente } from "@/lib/supabase";

export default function PaginaDashboard() {
  const roteador = useRouter();
  const [nomeProfissional, setNomeProfissional] = useState<string>("");

  useEffect(() => {
    async function carregarProfissional() {
      const resposta = await fetch("/api/profissionais/eu");
      if (resposta.ok) {
        const profissional = await resposta.json();
        setNomeProfissional(profissional.nome);
      }
    }
    carregarProfissional();
  }, []);

  async function aoSair() {
    await supabaseCliente.auth.signOut();
    roteador.push("/login");
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">
        Bem-vinda ao Vita Sessio{nomeProfissional ? `, ${nomeProfissional}` : ""}!
      </h1>
      <p className="text-gray-500">Seu painel está sendo configurado.</p>
      <button
        onClick={aoSair}
        className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 text-gray-700"
      >
        Sair
      </button>
    </div>
  );
}
