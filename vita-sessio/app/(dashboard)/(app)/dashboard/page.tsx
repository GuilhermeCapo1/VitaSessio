"use client";

import { useEffect, useState } from "react";
import { supabaseCliente } from "@/lib/supabase";

export default function PaginaDashboard() {
  const [nomeProfissional, setNomeProfissional] = useState("");

  useEffect(() => {
    async function carregarNome() {
      const {
        data: { session },
      } = await supabaseCliente.auth.getSession();
      const token = session?.access_token;
      const resp = await fetch("/api/profissionais/eu", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (resp.ok) {
        const prof = await resp.json();
        setNomeProfissional(prof.nome ?? "");
      }
    }
    carregarNome();
  }, []);

  return (
    <div className="px-8 md:px-10 py-10">
      <h1 className="font-display text-3xl text-[#1E2A3A] leading-tight">
        Bem-vinda{nomeProfissional ? `, ${nomeProfissional}` : ""}!
      </h1>
      <p className="text-[#1E2A3A]/50 mt-2 text-sm">
        Seu painel está sendo configurado. Em breve você verá suas estatísticas aqui.
      </p>
    </div>
  );
}
