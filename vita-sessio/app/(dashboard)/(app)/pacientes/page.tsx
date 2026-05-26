"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, UserPlus, ChevronRight, User } from "lucide-react";
import { supabaseCliente } from "@/lib/supabase";

type Paciente = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  dataNascimento: string | null;
};

export default function PaginaPacientes() {
  const roteador = useRouter();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);

  const buscarPacientes = useCallback(async (termo: string) => {
    const {
      data: { session },
    } = await supabaseCliente.auth.getSession();
    const token = session?.access_token;
    const url = termo
      ? `/api/pacientes?q=${encodeURIComponent(termo)}`
      : "/api/pacientes";
    const resp = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (resp.ok) setPacientes(await resp.json());
    setCarregando(false);
  }, []);

  useEffect(() => {
    buscarPacientes("");
  }, [buscarPacientes]);

  useEffect(() => {
    if (carregando) return;
    const timer = setTimeout(() => buscarPacientes(busca), 300);
    return () => clearTimeout(timer);
  }, [busca, buscarPacientes, carregando]);

  function calcularIdade(dataNascimento: string | null): string {
    if (!dataNascimento) return "";
    const hoje = new Date();
    const nasc = new Date(dataNascimento);
    let idade = hoje.getFullYear() - nasc.getFullYear();
    if (
      nasc.getMonth() > hoje.getMonth() ||
      (nasc.getMonth() === hoje.getMonth() && nasc.getDate() > hoje.getDate())
    ) {
      idade--;
    }
    return `${idade} anos`;
  }

  return (
    <div className="px-8 md:px-10 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl text-[#1E2A3A]">Pacientes</h1>
          <p className="text-[#1E2A3A]/50 mt-1 text-sm">
            {!carregando &&
              (pacientes.length > 0
                ? `${pacientes.length} paciente${pacientes.length !== 1 ? "s" : ""}`
                : "Nenhum paciente cadastrado")}
          </p>
        </div>
        <Link
          href="/pacientes/novo"
          className="flex items-center gap-2 px-4 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-all duration-200"
        >
          <UserPlus size={16} />
          Novo paciente
        </Link>
      </div>

      <div className="relative mb-6 max-w-sm">
        <Search
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1E2A3A]/30 pointer-events-none"
        />
        <input
          type="text"
          placeholder="Buscar por nome..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="w-full h-10 pl-9 pr-4 border border-[#D4C5C0] bg-white rounded-md text-sm text-[#1E2A3A] placeholder:text-[#1E2A3A]/30 focus:outline-none focus:border-[#C9847A] transition-colors duration-200"
        />
      </div>

      {carregando ? (
        <p className="text-[#1E2A3A]/30 text-sm">Carregando...</p>
      ) : pacientes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-full bg-[#D4C5C0]/30 flex items-center justify-center mb-4">
            <User size={26} className="text-[#1E2A3A]/25" />
          </div>
          <p className="text-[#1E2A3A]/50 text-sm">
            {busca
              ? "Nenhum paciente encontrado para esta busca."
              : "Você ainda não tem pacientes cadastrados."}
          </p>
          {!busca && (
            <button
              onClick={() => roteador.push("/pacientes/novo")}
              className="mt-4 text-sm text-[#C9847A] hover:underline underline-offset-4"
            >
              Cadastrar primeiro paciente
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#D4C5C0]/40 border border-[#D4C5C0]/60 rounded-lg bg-white overflow-hidden">
          {pacientes.map((p) => (
            <Link
              key={p.id}
              href={`/pacientes/${p.id}`}
              className="flex items-center justify-between px-5 py-4 hover:bg-[#F7F4F2] transition-colors duration-150 group"
            >
              <div className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-[#C9847A]/15 flex items-center justify-center flex-shrink-0">
                  <span className="text-[#C9847A] text-sm font-medium">
                    {p.nome.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-[#1E2A3A]">{p.nome}</p>
                  <p className="text-xs text-[#1E2A3A]/40 mt-0.5">
                    {[p.telefone, calcularIdade(p.dataNascimento)]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              <ChevronRight
                size={16}
                className="text-[#1E2A3A]/25 group-hover:text-[#1E2A3A]/50 transition-colors"
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
