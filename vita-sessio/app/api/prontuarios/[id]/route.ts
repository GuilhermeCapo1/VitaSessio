import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { registrarAudit, extrairIpUserAgent } from "@/lib/audit";

const esquemaAtualizacao = z.object({
  dados: z.string().optional(),
  avaliacao: z.string().optional(),
  plano: z.string().optional(),
  transcricao: z.string().optional(),
  geradoPorIA: z.boolean().optional(),
  abordagemUtilizada: z.string().optional().nullable(),
  modeloUsado: z.enum(["DAP", "BIRP", "SOAP", "livre"]).optional(),
  comportamento: z.string().optional(),
  intervencao: z.string().optional(),
  resposta: z.string().optional(),
  subjetivo: z.string().optional(),
  objetivo: z.string().optional(),
  evolucaoLivre: z.string().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }
    const { id } = await params;
    const prontuario = await prisma.prontuario.findFirst({
      where: { id, profissionalId },
      include: {
        sessao: { select: { dataHora: true, duracaoMin: true, status: true } },
        paciente: { select: { id: true, nome: true } },
      },
    });
    if (!prontuario) {
      return NextResponse.json({ erro: "Prontuário não encontrado" }, { status: 404 });
    }
    const { ipAddress, userAgent } = extrairIpUserAgent(req);
    await registrarAudit({
      profissionalId,
      resourceType: "prontuario",
      resourceId: id,
      action: "visualizar",
      ipAddress,
      userAgent,
    });
    return NextResponse.json(prontuario);
  } catch (error) {
    console.error("[PRONTUARIOS_ID_GET] Erro:", error);
    return NextResponse.json({ erro: "Erro interno" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }
    const { id } = await params;

    const existente = await prisma.prontuario.findFirst({
      where: { id, profissionalId },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json({ erro: "Prontuário não encontrado" }, { status: 404 });
    }

    const corpo = await req.json();
    const resultado = esquemaAtualizacao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { dados, avaliacao, plano, transcricao, geradoPorIA, abordagemUtilizada, modeloUsado, comportamento, intervencao, resposta, subjetivo, objetivo, evolucaoLivre } = resultado.data;

    const prontuario = await prisma.prontuario.update({
      where: { id },
      data: {
        ...(dados !== undefined && { dados }),
        ...(avaliacao !== undefined && { avaliacao }),
        ...(plano !== undefined && { plano }),
        ...(transcricao !== undefined && { transcricao }),
        ...(geradoPorIA !== undefined && { geradoPorIA }),
        ...(abordagemUtilizada !== undefined && { abordagemUtilizada }),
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
      resourceId: id,
      action: "editar",
      newValues: { geradoPorIA: prontuario.geradoPorIA, atualizadoEm: prontuario.atualizadoEm },
      ipAddress,
      userAgent,
    });

    return NextResponse.json(prontuario);
  } catch (error) {
    console.error("[PRONTUARIOS_ID_PATCH] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao atualizar prontuário" },
      { status: 500 }
    );
  }
}
