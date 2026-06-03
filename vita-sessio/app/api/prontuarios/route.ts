import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { registrarAudit, extrairIpUserAgent } from "@/lib/audit";

const esquemaCriacao = z.object({
  sessaoId: z.string().uuid("ID da sessão inválido"),
  dados: z.string().optional(),
  avaliacao: z.string().optional(),
  plano: z.string().optional(),
  modeloUsado: z.enum(["DAP", "BIRP", "SOAP", "livre"]).optional(),
  comportamento: z.string().optional(),
  intervencao: z.string().optional(),
  resposta: z.string().optional(),
  subjetivo: z.string().optional(),
  objetivo: z.string().optional(),
  evolucaoLivre: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const sessaoId = searchParams.get("sessaoId");
    const pacienteId = searchParams.get("pacienteId");

    // Filtro base: nunca retornar prontuários de sessões arquivadas
    const sessaoAtiva = { arquivado: false };

    if (sessaoId) {
      const prontuario = await prisma.prontuario.findFirst({
        where: { sessaoId, profissionalId, sessao: sessaoAtiva },
        include: {
          sessao: { select: { dataHora: true, duracaoMin: true, status: true } },
        },
      });
      if (!prontuario) {
        return NextResponse.json({ erro: "Prontuário não encontrado" }, { status: 404 });
      }
      const { ipAddress, userAgent } = extrairIpUserAgent(req);
      await registrarAudit({
        profissionalId,
        resourceType: "prontuario",
        resourceId: prontuario.id,
        action: "visualizar",
        ipAddress,
        userAgent,
      });
      return NextResponse.json(prontuario);
    }

    if (pacienteId) {
      const prontuarios = await prisma.prontuario.findMany({
        where: { pacienteId, profissionalId, sessao: sessaoAtiva },
        include: {
          sessao: { select: { dataHora: true, duracaoMin: true, status: true } },
        },
        orderBy: { sessao: { dataHora: "desc" } },
      });
      return NextResponse.json(prontuarios);
    }

    // Sessões realizadas sem prontuário
    if (searchParams.get("pendentes") === "true") {
      const sessoes = await prisma.sessao.findMany({
        where: {
          profissionalId,
          arquivado: false,
          status: "realizada",
          prontuario: { is: null },
        },
        include: { paciente: { select: { id: true, nome: true } } },
        orderBy: { dataHora: "desc" },
      });
      return NextResponse.json(sessoes);
    }

    // Listar todos os prontuários do profissional
    const busca = searchParams.get("q")?.trim();
    const limite = searchParams.get("limite");
    const limiteNum = limite ? parseInt(limite, 10) : undefined;
    const take = limiteNum && !isNaN(limiteNum) ? Math.min(limiteNum, 100) : undefined;

    const prontuarios = await prisma.prontuario.findMany({
      where: {
        profissionalId,
        sessao: sessaoAtiva,
        ...(busca
          ? { paciente: { nome: { contains: busca, mode: "insensitive" } } }
          : {}),
      },
      include: {
        sessao: { select: { dataHora: true, duracaoMin: true, status: true } },
        paciente: { select: { id: true, nome: true } },
      },
      orderBy: { sessao: { dataHora: "desc" } },
      ...(take !== undefined ? { take } : {}),
    });
    return NextResponse.json(prontuarios);
  } catch (error) {
    console.error("[PRONTUARIOS_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao buscar prontuário" },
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
    const resultado = esquemaCriacao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { sessaoId, dados, avaliacao, plano, modeloUsado, comportamento, intervencao, resposta, subjetivo, objetivo, evolucaoLivre } = resultado.data;

    const sessao = await prisma.sessao.findFirst({
      where: { id: sessaoId, profissionalId, arquivado: false },
      select: { id: true, pacienteId: true },
    });
    if (!sessao) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }

    const jaExiste = await prisma.prontuario.findUnique({
      where: { sessaoId },
      select: { id: true },
    });
    if (jaExiste) {
      return NextResponse.json(
        { erro: "Já existe um prontuário para esta sessão." },
        { status: 409 }
      );
    }

    const prontuario = await prisma.prontuario.create({
      data: {
        sessaoId,
        profissionalId,
        pacienteId: sessao.pacienteId,
        dados,
        avaliacao,
        plano,
        ...(modeloUsado !== undefined && { modeloUsado }),
        ...(comportamento !== undefined && { comportamento }),
        ...(intervencao !== undefined && { intervencao }),
        ...(resposta !== undefined && { resposta }),
        ...(subjetivo !== undefined && { subjetivo }),
        ...(objetivo !== undefined && { objetivo }),
        ...(evolucaoLivre !== undefined && { evolucaoLivre }),
      },
    });

    const { ipAddress, userAgent } = extrairIpUserAgent(req);
    await registrarAudit({
      profissionalId,
      resourceType: "prontuario",
      resourceId: prontuario.id,
      action: "criar",
      newValues: { sessaoId, pacienteId: sessao.pacienteId, criadoEm: prontuario.criadoEm },
      ipAddress,
      userAgent,
    });

    return NextResponse.json(prontuario, { status: 201 });
  } catch (error) {
    console.error("[PRONTUARIOS_POST] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao criar prontuário" },
      { status: 500 }
    );
  }
}
