import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { registrarAudit, extrairIpUserAgent } from "@/lib/audit";

const esquemaNovoPaciente = z.object({
  nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  telefone: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  dataNascimento: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const data = new Date(val);
        return !isNaN(data.getTime()) && data < new Date();
      },
      { message: "Data de nascimento inválida" }
    ),
  observacoes: z.string().optional(),
  contatoEmergenciaNome: z.string().optional(),
  contatoEmergenciaTelefone: z.string().optional(),
  contatoEmergenciaRelacao: z.string().optional(),
  planoSaude: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const q = searchParams.get("q")?.trim();

    const pacientes = await prisma.paciente.findMany({
      where: {
        profissionalId,
        arquivado: false,
        ...(q ? { nome: { contains: q, mode: "insensitive" } } : {}),
      },
      select: {
        id: true,
        nome: true,
        telefone: true,
        email: true,
        dataNascimento: true,
        valorSessao: true,
        criadoEm: true,
      },
      orderBy: { nome: "asc" },
    });

    return NextResponse.json(pacientes);
  } catch (error) {
    console.error("[PACIENTES_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao listar pacientes" },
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
    const resultado = esquemaNovoPaciente.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const {
      nome,
      telefone,
      email,
      dataNascimento,
      observacoes,
      contatoEmergenciaNome,
      contatoEmergenciaTelefone,
      contatoEmergenciaRelacao,
      planoSaude,
    } = resultado.data;

    const paciente = await prisma.paciente.create({
      data: {
        profissionalId,
        nome,
        telefone: telefone || null,
        email: email || null,
        dataNascimento: dataNascimento ? new Date(dataNascimento) : null,
        observacoes: observacoes || null,
        contatoEmergenciaNome: contatoEmergenciaNome || null,
        contatoEmergenciaTelefone: contatoEmergenciaTelefone || null,
        contatoEmergenciaRelacao: contatoEmergenciaRelacao || null,
        planoSaude: planoSaude || null,
      },
    });

    const { ipAddress, userAgent } = extrairIpUserAgent(req);
    await registrarAudit({
      profissionalId,
      resourceType: "paciente",
      resourceId: paciente.id,
      action: "criar",
      newValues: { nome: paciente.nome, email: paciente.email, criadoEm: paciente.criadoEm },
      ipAddress,
      userAgent,
    });

    return NextResponse.json(paciente, { status: 201 });
  } catch (error) {
    console.error("[PACIENTES_POST] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao cadastrar paciente" },
      { status: 500 }
    );
  }
}
