import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { enviarEmailConfirmacaoSessao } from "@/lib/resend";

const esquemaNovaSessao = z.object({
  pacienteId: z.string().uuid("ID do paciente inválido"),
  dataHora: z.string().datetime("Data/hora inválida"),
  duracaoMin: z.number().int().min(10).max(240),
  valor: z.number().min(0),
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

    const { pacienteId, dataHora, duracaoMin, valor } = resultado.data;

    // Verificar conflito de horário
    const novaDataHora = new Date(dataHora);
    const novoFim = new Date(novaDataHora.getTime() + duracaoMin * 60_000);
    const limiteInferior = new Date(novaDataHora.getTime() - 240 * 60_000);

    const candidatos = await prisma.sessao.findMany({
      where: {
        profissionalId,
        arquivado: false,
        status: { notIn: ["cancelada", "falta"] },
        dataHora: { gte: limiteInferior, lt: novoFim },
      },
      select: { dataHora: true, duracaoMin: true },
    });

    const temConflito = candidatos.some((s) => {
      const fim = new Date(s.dataHora.getTime() + s.duracaoMin * 60_000);
      return fim > novaDataHora;
    });

    if (temConflito) {
      return NextResponse.json(
        { erro: "Já existe uma sessão agendada nesse horário." },
        { status: 409 }
      );
    }

    const paciente = await prisma.paciente.findFirst({
      where: { id: pacienteId, profissionalId, arquivado: false },
      select: { id: true },
    });
    if (!paciente) {
      return NextResponse.json(
        { erro: "Paciente não encontrado" },
        { status: 404 }
      );
    }

    const sessao = await prisma.sessao.create({
      data: {
        profissionalId,
        pacienteId,
        dataHora: new Date(dataHora),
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
      }).catch(() => {
        // Falha no email não cancela o agendamento
      });
    }

    return NextResponse.json(sessao, { status: 201 });
  } catch (error) {
    console.error("[SESSOES_POST] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao criar sessão" },
      { status: 500 }
    );
  }
}
