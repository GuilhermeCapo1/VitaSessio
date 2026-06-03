import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { enviarEmailConfirmacaoSessao } from "@/lib/resend";
import { enviarMensagemWhatsApp } from "@/lib/zapi";
import { mensagemConfirmacaoAgendamento } from "@/lib/templates-whatsapp";
import {
  criarEventoCalendario,
  renovarAccessToken,
} from "@/lib/google-calendar";

const esquemaNovaSessao = z.object({
  pacienteId: z.string().uuid("ID do paciente inválido"),
  dataHora: z.string().datetime("Data/hora inválida"),
  duracaoMin: z.number().int().min(10).max(240),
  valor: z.number().min(0),
  recorrencia: z.enum(["semanal", "quinzenal", "mensal"]).optional(),
  quantidadeSemanas: z.number().int().min(1).max(52).optional(),
});

function inicioSemanaAtual(): Date {
  const hoje = new Date();
  const diaSemana = hoje.getDay();
  const diasAteSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
  const segunda = new Date(hoje);
  segunda.setDate(hoje.getDate() + diasAteSegunda);
  segunda.setHours(0, 0, 0, 0);
  return segunda;
}

async function verificarConflito(
  profissionalId: string,
  dataHora: Date,
  duracaoMin: number
): Promise<boolean> {
  const novoFim = new Date(dataHora.getTime() + duracaoMin * 60_000);
  const limiteInferior = new Date(dataHora.getTime() - 240 * 60_000);

  const candidatos = await prisma.sessao.findMany({
    where: {
      profissionalId,
      arquivado: false,
      status: { notIn: ["cancelada", "falta"] },
      dataHora: { gte: limiteInferior, lt: novoFim },
    },
    select: { dataHora: true, duracaoMin: true },
  });

  return candidatos.some((s) => {
    const fim = new Date(s.dataHora.getTime() + s.duracaoMin * 60_000);
    return fim > dataHora;
  });
}

function gerarDatasRecorrencia(
  base: Date,
  recorrencia: "semanal" | "quinzenal" | "mensal",
  quantidade: number
): Date[] {
  const datas: Date[] = [];
  for (let i = 0; i < quantidade; i++) {
    const d = new Date(base);
    if (recorrencia === "semanal") {
      d.setDate(base.getDate() + i * 7);
    } else if (recorrencia === "quinzenal") {
      d.setDate(base.getDate() + i * 14);
    } else {
      d.setMonth(base.getMonth() + i);
    }
    datas.push(d);
  }
  return datas;
}

async function sincronizarComGoogle(
  profissionalId: string,
  sessaoId: string,
  dadosSessao: {
    dataHora: Date;
    duracaoMin: number;
    pacienteNome: string;
    especialidade: string;
    googleCalendarId: string;
    googleAccessToken: string;
    googleTokenExpiry: Date | null;
  }
): Promise<void> {
  let tokenAtivo = dadosSessao.googleAccessToken;

  if (
    !dadosSessao.googleTokenExpiry ||
    dadosSessao.googleTokenExpiry <= new Date()
  ) {
    tokenAtivo = await renovarAccessToken(profissionalId);
  }

  const googleEventId = await criarEventoCalendario(
    tokenAtivo,
    dadosSessao.googleCalendarId,
    {
      dataHora: dadosSessao.dataHora,
      duracaoMin: dadosSessao.duracaoMin,
      pacienteNome: dadosSessao.pacienteNome,
      especialidade: dadosSessao.especialidade,
    }
  );

  await prisma.sessao.update({
    where: { id: sessaoId },
    data: { googleEventId },
  });
}

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const inicioParam = searchParams.get("inicio");
    const pacienteIdParam = searchParams.get("pacienteId");

    let sessoes;

    const incluirCobranca = searchParams.get("incluirCobranca") === "true";
    const fimParam = searchParams.get("fim");

    const includeBase = {
      paciente: { select: { id: true, nome: true } },
      ...(incluirCobranca
        ? {
            cobranca: {
              select: {
                id: true,
                status: true,
                valor: true,
                metodoPagamento: true,
                asaasCobrancaId: true,
                asaasPixQrCode: true,
                asaasPixQrCodeImagem: true,
                paidAt: true,
              },
            },
          }
        : {}),
    };

    if (pacienteIdParam) {
      sessoes = await prisma.sessao.findMany({
        where: { profissionalId, pacienteId: pacienteIdParam, arquivado: false },
        include: includeBase,
        orderBy: { dataHora: "desc" },
      });
    } else if (inicioParam && fimParam) {
      sessoes = await prisma.sessao.findMany({
        where: {
          profissionalId,
          arquivado: false,
          dataHora: { gte: new Date(inicioParam), lt: new Date(fimParam) },
        },
        include: includeBase,
        orderBy: { dataHora: "desc" },
      });
    } else {
      const inicioSemana = inicioParam ? new Date(inicioParam) : inicioSemanaAtual();
      const fimSemana = new Date(inicioSemana);
      fimSemana.setDate(fimSemana.getDate() + 7);

      sessoes = await prisma.sessao.findMany({
        where: {
          profissionalId,
          arquivado: false,
          dataHora: { gte: inicioSemana, lt: fimSemana },
        },
        include: includeBase,
        orderBy: { dataHora: "asc" },
      });
    }

    return NextResponse.json(sessoes);
  } catch (error) {
    console.error("[SESSOES_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao listar sessões" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await req.json();
    const resultado = esquemaNovaSessao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { pacienteId, dataHora, duracaoMin, valor, recorrencia, quantidadeSemanas } =
      resultado.data;

    const paciente = await prisma.paciente.findFirst({
      where: { id: pacienteId, profissionalId, arquivado: false },
      select: { id: true, nome: true, email: true, telefone: true },
    });
    if (!paciente) {
      return NextResponse.json(
        { erro: "Paciente não encontrado" },
        { status: 404 }
      );
    }

    const profissional = await prisma.profissional.findUnique({
      where: { id: profissionalId },
      select: {
        nome: true,
        telefone: true,
        especialidade: true,
        googleSyncAtivo: true,
        googleAccessToken: true,
        googleRefreshToken: true,
        googleTokenExpiry: true,
        googleCalendarId: true,
      },
    });

    // Sessão simples (sem recorrência)
    if (!recorrencia) {
      const novaDataHora = new Date(dataHora);
      const temConflito = await verificarConflito(profissionalId, novaDataHora, duracaoMin);

      if (temConflito) {
        return NextResponse.json(
          { erro: "Já existe uma sessão agendada nesse horário." },
          { status: 409 }
        );
      }

      const sessao = await prisma.sessao.create({
        data: {
          profissionalId,
          pacienteId,
          dataHora: novaDataHora,
          duracaoMin,
          valor,
          status: "agendada",
        },
        include: {
          paciente: { select: { nome: true, email: true } },
          profissional: { select: { nome: true } },
        },
      });

      if (sessao.paciente.email) {
        enviarEmailConfirmacaoSessao({
          emailPaciente: sessao.paciente.email,
          nomePaciente: sessao.paciente.nome,
          nomePsicologa: sessao.profissional.nome,
          dataHora: sessao.dataHora,
          duracaoMin: sessao.duracaoMin,
        }).catch(() => {});
      }

      if (paciente.telefone && profissional) {
        enviarMensagemWhatsApp(
          paciente.telefone,
          mensagemConfirmacaoAgendamento({
            nomePaciente: paciente.nome,
            nomeProfissional: profissional.nome,
            especialidade: profissional.especialidade,
            dataHora: novaDataHora,
            duracaoMin,
            telefoneProfissional: profissional.telefone ?? null,
          })
        ).catch(() => {});
      }

      if (
        profissional?.googleSyncAtivo &&
        profissional.googleAccessToken &&
        profissional.googleCalendarId
      ) {
        sincronizarComGoogle(profissionalId, sessao.id, {
          dataHora: novaDataHora,
          duracaoMin,
          pacienteNome: paciente.nome,
          especialidade: profissional.especialidade,
          googleCalendarId: profissional.googleCalendarId,
          googleAccessToken: profissional.googleAccessToken,
          googleTokenExpiry: profissional.googleTokenExpiry,
        }).catch((e) => console.error("[GOOGLE_CALENDAR] Erro ao criar evento:", e));
      }

      return NextResponse.json(sessao, { status: 201 });
    }

    // Sessões recorrentes
    const quantidade = quantidadeSemanas ?? 1;
    const grupoId = crypto.randomUUID();
    const baseDataHora = new Date(dataHora);
    const datas = gerarDatasRecorrencia(baseDataHora, recorrencia, quantidade);

    const datasLimpas: Date[] = [];
    const datasIgnoradas: string[] = [];

    for (const data of datas) {
      const temConflito = await verificarConflito(profissionalId, data, duracaoMin);
      if (temConflito) {
        datasIgnoradas.push(data.toISOString());
      } else {
        datasLimpas.push(data);
      }
    }

    if (datasLimpas.length === 0) {
      return NextResponse.json(
        {
          erro: "Todas as datas da recorrência têm conflito.",
          datasIgnoradas,
        },
        { status: 409 }
      );
    }

    const sessoesCriadas = await prisma.$transaction(
      datasLimpas.map((data) =>
        prisma.sessao.create({
          data: {
            profissionalId,
            pacienteId,
            dataHora: data,
            duracaoMin,
            valor,
            status: "agendada",
            recorrencia,
            recorrenciaGrupoId: grupoId,
          },
        })
      )
    );

    // Email apenas para a primeira sessão
    if (paciente.email && sessoesCriadas.length > 0 && profissional) {
      enviarEmailConfirmacaoSessao({
        emailPaciente: paciente.email,
        nomePaciente: paciente.nome,
        nomePsicologa: profissional.nome,
        dataHora: sessoesCriadas[0].dataHora,
        duracaoMin: sessoesCriadas[0].duracaoMin,
      }).catch(() => {});
    }

    // WhatsApp para cada sessão criada
    if (paciente.telefone && profissional) {
      for (const sessao of sessoesCriadas) {
        enviarMensagemWhatsApp(
          paciente.telefone,
          mensagemConfirmacaoAgendamento({
            nomePaciente: paciente.nome,
            nomeProfissional: profissional.nome,
            especialidade: profissional.especialidade,
            dataHora: sessao.dataHora,
            duracaoMin,
            telefoneProfissional: profissional.telefone ?? null,
          })
        ).catch(() => {});
      }
    }

    // Google Calendar para cada sessão criada
    if (
      profissional?.googleSyncAtivo &&
      profissional.googleAccessToken &&
      profissional.googleCalendarId
    ) {
      for (const sessao of sessoesCriadas) {
        sincronizarComGoogle(profissionalId, sessao.id, {
          dataHora: sessao.dataHora,
          duracaoMin,
          pacienteNome: paciente.nome,
          especialidade: profissional.especialidade,
          googleCalendarId: profissional.googleCalendarId,
          googleAccessToken: profissional.googleAccessToken,
          googleTokenExpiry: profissional.googleTokenExpiry,
        }).catch((e) => console.error("[GOOGLE_CALENDAR] Erro ao criar evento recorrente:", e));
      }
    }

    return NextResponse.json({ sessoes: sessoesCriadas, datasIgnoradas }, { status: 201 });
  } catch (error) {
    console.error("[SESSOES_POST] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao criar sessão" },
      { status: 500 }
    );
  }
}
