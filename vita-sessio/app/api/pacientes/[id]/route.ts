import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { registrarAudit, extrairIpUserAgent } from "@/lib/audit";

const esquemaEdicao = z.object({
  nome: z.string().min(2).optional(),
  telefone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  dataNascimento: z.string().optional(),
  observacoes: z.string().optional(),
  contatoEmergenciaNome: z.string().optional(),
  contatoEmergenciaTelefone: z.string().optional(),
  contatoEmergenciaRelacao: z.string().optional(),
  planoSaude: z.string().optional(),
  modeloProntuario: z.enum(["DAP", "BIRP", "SOAP", "livre"]).optional(),
  consentimentoGravacao: z.boolean().optional(),
  valorSessao: z.string().refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) >= 0, "Valor inválido").optional().or(z.literal("")).or(z.null()),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const paciente = await prisma.paciente.findFirst({
      where: { id, profissionalId, arquivado: false },
      select: {
        id: true,
        nome: true,
        telefone: true,
        email: true,
        dataNascimento: true,
        observacoes: true,
        contatoEmergenciaNome: true,
        contatoEmergenciaTelefone: true,
        contatoEmergenciaRelacao: true,
        planoSaude: true,
        valorSessao: true,
        modeloProntuario: true,
        consentimentoGravacao: true,
        consentimentoGravacaoDataEm: true,
        criadoEm: true,
        atualizadoEm: true,
      },
    });

    if (!paciente) {
      return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
    }

    return NextResponse.json(paciente);
  } catch (error) {
    console.error("[PACIENTES_ID_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao buscar paciente" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const existente = await prisma.paciente.findFirst({
      where: { id, profissionalId, arquivado: false },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
    }

    const corpo = await req.json();
    const resultado = esquemaEdicao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const d = resultado.data;

    const paciente = await prisma.paciente.update({
      where: { id },
      data: {
        ...(d.nome !== undefined && { nome: d.nome }),
        ...(d.telefone !== undefined && { telefone: d.telefone || null }),
        ...(d.email !== undefined && { email: d.email || null }),
        ...(d.dataNascimento !== undefined && {
          dataNascimento: d.dataNascimento ? new Date(d.dataNascimento) : null,
        }),
        ...(d.observacoes !== undefined && { observacoes: d.observacoes || null }),
        ...(d.contatoEmergenciaNome !== undefined && {
          contatoEmergenciaNome: d.contatoEmergenciaNome || null,
        }),
        ...(d.contatoEmergenciaTelefone !== undefined && {
          contatoEmergenciaTelefone: d.contatoEmergenciaTelefone || null,
        }),
        ...(d.contatoEmergenciaRelacao !== undefined && {
          contatoEmergenciaRelacao: d.contatoEmergenciaRelacao || null,
        }),
        ...(d.planoSaude !== undefined && { planoSaude: d.planoSaude || null }),
        ...(d.modeloProntuario !== undefined && { modeloProntuario: d.modeloProntuario }),
        ...(d.consentimentoGravacao !== undefined && {
          consentimentoGravacao: d.consentimentoGravacao,
          consentimentoGravacaoDataEm: d.consentimentoGravacao ? new Date() : null,
        }),
        ...(d.valorSessao !== undefined && {
          valorSessao: d.valorSessao ? parseFloat(d.valorSessao) : null,
        }),
      },
    });

    const { ipAddress, userAgent } = extrairIpUserAgent(req);
    await registrarAudit({
      profissionalId,
      resourceType: "paciente",
      resourceId: id,
      action: "editar",
      newValues: { nome: paciente.nome, email: paciente.email, atualizadoEm: paciente.atualizadoEm },
      ipAddress,
      userAgent,
    });

    return NextResponse.json(paciente);
  } catch (error) {
    console.error("[PACIENTES_ID_PATCH] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao atualizar paciente" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const existente = await prisma.paciente.findFirst({
      where: { id, profissionalId },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
    }

    await prisma.paciente.update({
      where: { id },
      data: { arquivado: true },
    });

    const { ipAddress, userAgent } = extrairIpUserAgent(req);
    await registrarAudit({
      profissionalId,
      resourceType: "paciente",
      resourceId: id,
      action: "arquivar",
      ipAddress,
      userAgent,
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("[PACIENTES_ID_DELETE] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao arquivar paciente" },
      { status: 500 }
    );
  }
}
