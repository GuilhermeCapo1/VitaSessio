"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Clock, Users, TrendingUp, CircleDollarSign, ChevronRight, FileText } from "lucide-react";
import { supabaseCliente } from "@/lib/supabase";

type Sessao = {
  id: string;
  dataHora: string;
  duracaoMin: number;
  valor: string | number;
  status: "agendada" | "realizada" | "cancelada" | "falta";
  paciente: { id: string; nome: string };
};

type Cobranca = {
  id: string;
  valor: string | number;
  status: string;
};

type ProntuarioRecente = {
  id: string;
  sessaoId: string;
  dados: string | null;
  sessao: { dataHora: string };
  paciente: { nome: string };
};

/* Cores dos badges por status (azul, verde, vermelho, cinza conforme spec) */
const COR_BADGE: Record<string, string> = {
  agendada:  "bg-blue-50 text-blue-600",
  realizada: "bg-emerald-50 text-emerald-700",
  cancelada: "bg-red-50 text-red-500",
  falta:     "bg-gray-100 text-gray-500",
};

const ROTULO_STATUS: Record<string, string> = {
  agendada:  "Agendada",
  realizada: "Realizada",
  cancelada: "Cancelada",
  falta:     "Falta",
};

function saudacao(): string {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

function segundaFeira(d: Date): Date {
  const r = new Date(d);
  const dia = r.getDay();
  r.setDate(r.getDate() + (dia === 0 ? -6 : 1 - dia));
  r.setHours(0, 0, 0, 0);
  return r;
}

function ehHoje(iso: string): boolean {
  const d = new Date(iso);
  const h = new Date();
  return (
    d.getFullYear() === h.getFullYear() &&
    d.getMonth() === h.getMonth() &&
    d.getDate() === h.getDate()
  );
}

function formatarHora(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function inicialAvatar(nome: string): string {
  return nome.trim().charAt(0).toUpperCase();
}

export default function PaginaDashboard() {
  const [nome, setNome] = useState("");
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [totalPacientes, setTotalPacientes] = useState(0);
  const [pendenteSemana, setPendenteSemana] = useState(0);
  const [prontuariosRecentes, setProntuariosRecentes] = useState<ProntuarioRecente[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function carregar() {
      const {
        data: { session },
      } = await supabaseCliente.auth.getSession();
      const token = session?.access_token;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const inicio = segundaFeira(new Date()).toISOString().substring(0, 10);

      const [respProf, respSessoes, respPacientes, respCobrancas, respProntuarios] =
        await Promise.all([
          fetch("/api/profissionais/eu", { headers }),
          fetch(`/api/sessoes?inicio=${inicio}`, { headers }),
          fetch("/api/pacientes", { headers }),
          fetch(`/api/cobrancas?status=pendente&inicio=${inicio}`, { headers }),
          fetch("/api/prontuarios?limite=3", { headers }),
        ]);

      if (respProf.ok) setNome((await respProf.json()).nome ?? "");
      if (respSessoes.ok) setSessoes(await respSessoes.json());
      if (respPacientes.ok) setTotalPacientes((await respPacientes.json()).length);
      if (respCobrancas.ok) {
        const cobs: Cobranca[] = await respCobrancas.json();
        const total = cobs.reduce((acc, c) => acc + parseFloat(String(c.valor)), 0);
        setPendenteSemana(total);
      }
      if (respProntuarios.ok) setProntuariosRecentes(await respProntuarios.json());

      setCarregando(false);
    }
    carregar();
  }, []);

  /* Derivações */
  const sessoesHoje = sessoes
    .filter((s) => ehHoje(s.dataHora))
    .sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime());

  const proximasSessoes = sessoes
    .filter(
      (s) =>
        !ehHoje(s.dataHora) &&
        new Date(s.dataHora) > new Date() &&
        s.status === "agendada"
    )
    .slice(0, 5);

  const faturamentoSemana = sessoes
    .filter((s) => s.status === "realizada")
    .reduce((acc, s) => acc + parseFloat(String(s.valor)), 0);

  const sessoesAtivasSemana = sessoes.filter(
    (s) => s.status !== "cancelada" && s.status !== "falta"
  ).length;

  const dataBR = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  if (carregando) {
    return (
      <div className="px-8 md:px-10 py-10 text-[#1E2A3A]/30 text-sm">
        Carregando...
      </div>
    );
  }

  return (
    <div className="px-6 md:px-10 py-10 max-w-5xl">
      {/* Cabeçalho */}
      <div className="mb-8">
        <h1 className="font-display text-3xl text-[#1E2A3A]">
          {saudacao()}{nome ? `, ${nome.split(" ")[0]}` : ""}!
        </h1>
        <p className="text-sm text-[#1E2A3A]/50 mt-1 capitalize">{dataBR}</p>
      </div>

      {/* 5 Cards de KPI */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        <CardStat
          icone={<Calendar size={17} />}
          label="Sessões hoje"
          valor={String(sessoesHoje.length)}
        />
        <CardStat
          icone={<Clock size={17} />}
          label="Sessões esta semana"
          valor={String(sessoesAtivasSemana)}
        />
        <CardStat
          icone={<Users size={17} />}
          label="Pacientes ativos"
          valor={String(totalPacientes)}
        />
        <CardStat
          icone={<TrendingUp size={17} />}
          label="Faturado esta semana"
          valor={`R$ ${faturamentoSemana.toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
        />
        <CardStat
          icone={<CircleDollarSign size={17} />}
          label="Pendente de pagamento"
          valor={`R$ ${pendenteSemana.toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          corIcone="text-amber-500"
        />
      </div>

      {/* Sessões hoje + Próximas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Sessões de hoje */}
        <section className="bg-white border border-[#D4C5C0]/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
              Sessões de hoje
            </h2>
            <Link
              href="/agenda"
              className="text-xs text-[#C9847A] hover:underline transition-colors"
            >
              Ver agenda
            </Link>
          </div>

          {sessoesHoje.length === 0 ? (
            <div className="py-3">
              <p className="text-sm text-[#1E2A3A]/35 mb-3">
                Nenhuma sessão agendada para hoje.
              </p>
              <Link
                href="/agenda"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E2A3A]/60 border border-[#D4C5C0] rounded-md px-3 py-1.5 hover:border-[#C9847A] hover:text-[#C9847A] transition-colors"
              >
                <Calendar size={12} />
                Agendar sessão
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#D4C5C0]/30">
              {sessoesHoje.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium tabular-nums text-[#1E2A3A]/50 w-11 shrink-0">
                      {formatarHora(s.dataHora)}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[#1E2A3A]">
                        {s.paciente.nome}
                      </p>
                      <p className="text-xs text-[#1E2A3A]/40">{s.duracaoMin} min</p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${COR_BADGE[s.status]}`}
                  >
                    {ROTULO_STATUS[s.status]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Próximas esta semana */}
        <section className="bg-white border border-[#D4C5C0]/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
              Próximas esta semana
            </h2>
          </div>

          {proximasSessoes.length === 0 ? (
            <p className="text-sm text-[#1E2A3A]/35 py-3">
              Nenhuma sessão agendada para os próximos dias.
            </p>
          ) : (
            <div className="divide-y divide-[#D4C5C0]/30">
              {proximasSessoes.map((s) => (
                <Link
                  key={s.id}
                  href={`/pacientes/${s.paciente.id}`}
                  className="flex items-center gap-3 py-2.5 group"
                >
                  {/* Avatar com inicial */}
                  <div className="w-8 h-8 rounded-full bg-[#C9847A]/15 flex items-center justify-center shrink-0">
                    <span className="text-xs font-semibold text-[#C9847A]">
                      {inicialAvatar(s.paciente.nome)}
                    </span>
                  </div>

                  {/* Dados */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-[#1E2A3A] truncate group-hover:text-[#C9847A] transition-colors">
                        {s.paciente.nome}
                      </p>
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full shrink-0 ${COR_BADGE[s.status]}`}
                      >
                        {ROTULO_STATUS[s.status]}
                      </span>
                    </div>
                    <p className="text-xs text-[#1E2A3A]/40 mt-0.5">
                      {new Date(s.dataHora).toLocaleDateString("pt-BR", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}{" "}
                      · {formatarHora(s.dataHora)} · {s.duracaoMin} min · R${" "}
                      {parseFloat(String(s.valor)).toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                      })}
                    </p>
                  </div>

                  <ChevronRight
                    size={14}
                    className="text-[#1E2A3A]/25 group-hover:text-[#C9847A] transition-colors shrink-0"
                  />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Últimos prontuários */}
      <section className="bg-white border border-[#D4C5C0]/60 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
            Últimos prontuários
          </h2>
          <Link
            href="/prontuarios"
            className="text-xs text-[#C9847A] hover:underline transition-colors"
          >
            Ver todos
          </Link>
        </div>

        {prontuariosRecentes.length === 0 ? (
          <div className="flex items-center gap-2 py-3 text-[#1E2A3A]/30">
            <FileText size={15} />
            <p className="text-sm">Nenhum prontuário registrado ainda.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#D4C5C0]/30">
            {prontuariosRecentes.map((p) => {
              const preview = p.dados?.trim().slice(0, 80);
              const dataFormatada = new Date(p.sessao.dataHora).toLocaleDateString(
                "pt-BR",
                { day: "numeric", month: "short" }
              );
              return (
                <Link
                  key={p.id}
                  href={`/prontuarios/${p.sessaoId}`}
                  className="flex items-start justify-between gap-4 py-3 group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1E2A3A] group-hover:text-[#C9847A] transition-colors">
                      {p.paciente.nome}
                    </p>
                    {preview ? (
                      <p className="text-xs text-[#1E2A3A]/45 mt-0.5 line-clamp-1">
                        {preview}
                        {p.dados && p.dados.length > 80 ? "…" : ""}
                      </p>
                    ) : (
                      <p className="text-xs text-[#1E2A3A]/25 mt-0.5 italic">
                        Sem conteúdo
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-[#1E2A3A]/35 shrink-0 mt-0.5">
                    {dataFormatada}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function CardStat({
  icone,
  label,
  valor,
  corIcone = "text-[#C9847A]",
}: {
  icone: React.ReactNode;
  label: string;
  valor: string;
  corIcone?: string;
}) {
  return (
    <div className="bg-white border border-[#D4C5C0]/60 rounded-xl p-4">
      <div className={`mb-3 ${corIcone}`}>{icone}</div>
      <p className="text-2xl font-semibold text-[#1E2A3A] leading-none mb-1 truncate">
        {valor}
      </p>
      <p className="text-xs text-[#1E2A3A]/45 leading-tight">{label}</p>
    </div>
  );
}
