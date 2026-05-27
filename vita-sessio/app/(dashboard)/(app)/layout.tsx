"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  Banknote,
  Settings,
  Menu,
  LogOut,
} from "lucide-react";
import { supabaseCliente } from "@/lib/supabase-cliente";
import { obterHeadersAuth } from "@/lib/auth-client";

const linksSidebar = [
  { href: "/dashboard", label: "Dashboard", Icone: LayoutDashboard },
  { href: "/pacientes", label: "Pacientes", Icone: Users },
  { href: "/agenda", label: "Agenda", Icone: Calendar },
  { href: "/prontuarios", label: "Prontuários", Icone: FileText },
  { href: "/financeiro", label: "Financeiro", Icone: Banknote },
  { href: "/configuracoes", label: "Configurações", Icone: Settings },
];

export default function LayoutApp({ children }: { children: React.ReactNode }) {
  const roteador = useRouter();
  const pathname = usePathname();
  const [sidebarAberta, setSidebarAberta] = useState(false);
  const [nomeProfissional, setNomeProfissional] = useState("");

  useEffect(() => {
    async function carregarNome() {
      const headers = await obterHeadersAuth();
      const resp = await fetch("/api/profissionais/eu", {
        headers,
      });
      if (resp.ok) {
        const prof = await resp.json();
        setNomeProfissional(prof.nome ?? "");
      }
    }
    carregarNome();
  }, []);

  async function aoSair() {
    await supabaseCliente.auth.signOut();
    roteador.push("/login");
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F4F2]">
      {sidebarAberta && (
        <div
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
          onClick={() => setSidebarAberta(false)}
        />
      )}

      <aside
        className={[
          "fixed inset-y-0 left-0 z-30 w-60 bg-[#1E2A3A] flex flex-col",
          "transform transition-transform duration-200 ease-in-out",
          "md:relative md:translate-x-0",
          sidebarAberta ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="h-16 flex items-center px-5 border-b border-white/10 flex-shrink-0">
          <Image
            src="/Logo.svg"
            alt="Vita Sessio"
            width={120}
            height={44}
            unoptimized
            style={{ height: "auto" }}
          />
        </div>

        <nav className="flex-1 py-5 px-3 space-y-0.5 overflow-y-auto">
          {linksSidebar.map(({ href, label, Icone }) => {
            const ativo =
              pathname === href ||
              (href !== "/dashboard" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setSidebarAberta(false)}
                className={[
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-150",
                  ativo
                    ? "bg-[#C9847A]/15 text-[#C9847A]"
                    : "text-[#F7F4F2]/55 hover:text-[#F7F4F2] hover:bg-white/5",
                ].join(" ")}
              >
                <Icone size={17} strokeWidth={1.75} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-4 py-4 flex-shrink-0">
          <p className="text-xs text-[#F7F4F2]/35 truncate mb-3 leading-none">
            {nomeProfissional}
          </p>
          <button
            onClick={aoSair}
            className="flex items-center gap-2 text-sm text-[#F7F4F2]/45 hover:text-[#F7F4F2] transition-colors duration-150"
          >
            <LogOut size={15} />
            Sair
          </button>
          <div className="text-xs text-[#F7F4F2]/25 mt-3">
            <Link href="/termos-de-uso" className="hover:text-[#F7F4F2]/50 transition-colors">
              Termos
            </Link>
            {" · "}
            <Link href="/politica-de-privacidade" className="hover:text-[#F7F4F2]/50 transition-colors">
              Privacidade
            </Link>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="md:hidden h-14 bg-[#1E2A3A] flex items-center justify-between px-4 flex-shrink-0">
          <button
            onClick={() => setSidebarAberta(true)}
            className="text-[#F7F4F2]/70 hover:text-[#F7F4F2] p-1"
            aria-label="Abrir menu"
          >
            <Menu size={22} />
          </button>
          <Image
            src="/Logo.svg"
            alt="Vita Sessio"
            width={110}
            height={40}
            unoptimized
            style={{ height: "auto" }}
          />
          <div className="w-8" />
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
