import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { registrarAudit } from "@/lib/audit";

const VERSAO_TERMOS = "1.0";

export async function POST(requisicao: NextRequest) {
  try {
    const corpo = await requisicao.json();
    const { nome, crp, email } = corpo;

    if (!nome || !crp || !email) {
      return NextResponse.json(
        { erro: "Nome, CRP e email são obrigatórios" },
        { status: 400 }
      );
    }

    // Verificar se já existe um profissional com este email
    const existente = await prisma.profissional.findUnique({
      where: { email },
    });

    if (existente) {
      return NextResponse.json(
        { erro: "Já existe um cadastro com este email" },
        { status: 409 }
      );
    }

    const agora = new Date();
    const profissional = await prisma.profissional.create({
      data: {
        nome,
        crp,
        email,
        consentimentoAceitoEm: agora,
        consentimentoVersao: VERSAO_TERMOS,
      },
    });

    await registrarAudit({
      profissionalId: profissional.id,
      resourceType: "conta",
      resourceId: profissional.id,
      action: "consentimento_aceito",
      newValues: {
        versao: VERSAO_TERMOS,
        aceitoEm: agora.toISOString(),
      },
    });

    return NextResponse.json(profissional, { status: 201 });
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao criar profissional" },
      { status: 500 }
    );
  }
}

export async function GET(requisicao: NextRequest) {
  try {
    // Obter token do cabeçalho de autorização
    const authHeader = requisicao.headers.get("authorization");
    const token = authHeader?.replace("Bearer ", "");

    if (!token) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return NextResponse.json({ erro: "Token inválido" }, { status: 401 });
    }

    const profissional = await prisma.profissional.findUnique({
      where: { email: user.email },
    });

    if (!profissional) {
      return NextResponse.json(
        { erro: "Profissional não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(profissional);
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao buscar profissional" },
      { status: 500 }
    );
  }
}
