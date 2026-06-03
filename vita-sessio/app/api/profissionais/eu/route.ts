import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { z } from "zod";

async function obterEmailAutenticado(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get("authorization");
  const tokenHeader = authHeader?.replace("Bearer ", "");
  if (tokenHeader) {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(tokenHeader);
    if (!error && user?.email) return user.email;
  }

  const listaCookies = await cookies();
  const tokenCookie = listaCookies.getAll().find(
    (c) => c.name.includes("auth-token") || c.name === "sb-access-token"
  );
  if (!tokenCookie) return null;

  let tokenAcesso: string;
  try {
    const tokenParseado: unknown = JSON.parse(tokenCookie.value);
    if (Array.isArray(tokenParseado)) {
      tokenAcesso = tokenParseado[0] as string;
    } else if (
      typeof tokenParseado === "object" &&
      tokenParseado !== null &&
      "access_token" in tokenParseado
    ) {
      tokenAcesso = (tokenParseado as { access_token: string }).access_token;
    } else {
      tokenAcesso = tokenCookie.value;
    }
  } catch {
    tokenAcesso = tokenCookie.value;
  }

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(tokenAcesso);
  if (error || !user?.email) return null;
  return user.email;
}

export async function GET(req: NextRequest) {
  try {
    const email = await obterEmailAutenticado(req);
    if (!email) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const profissional = await prisma.profissional.findUnique({
      where: { email },
      select: {
        id: true,
        nome: true,
        crp: true,
        email: true,
        telefone: true,
        onboardingFeito: true,
        valorSessaoPadrao: true,
        duracaoPadraoMin: true,
        horariosDisponiveis: true,
        especialidade: true,
        registroProfissional: true,
        abordagemTeorica: true,
        googleSyncAtivo: true,
      },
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
      { erro: "Erro interno ao buscar dados" },
      { status: 500 }
    );
  }
}

const especialidadesValidas = z.enum([
  "psicologia",
  "fisioterapia",
  "nutricao",
  "fonoaudiologia",
  "terapia_ocupacional",
  "outro",
]);

const abordagensValidas = z.enum([
  "psicanalise",
  "tcc",
  "humanista",
  "gestalt",
  "sistemica",
  "transpessoal",
  "integrativa",
]);

const esquemaAtualizacao = z.object({
  nome: z.string().min(3).optional(),
  crp: z.string().regex(/^\d{2}\/\d{5,6}$/).optional(),
  valorSessaoPadrao: z.number().min(0).optional(),
  duracaoPadraoMin: z.number().min(10).max(240).optional(),
  telefone: z.string().optional(),
  onboardingFeito: z.boolean().optional(),
  especialidade: especialidadesValidas.optional(),
  registroProfissional: z.string().optional(),
  abordagemTeorica: abordagensValidas.optional().nullable(),
  horariosDisponiveis: z
    .object({
      dias: z.array(z.string()),
      horarioInicio: z.string(),
      horarioFim: z.string(),
    })
    .optional(),
});

export async function PATCH(requisicao: NextRequest) {
  try {
    const email = await obterEmailAutenticado(requisicao);
    if (!email) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await requisicao.json();
    const resultado = esquemaAtualizacao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const d = resultado.data;

    const profissional = await prisma.profissional.update({
      where: { email },
      data: {
        ...(d.nome !== undefined && { nome: d.nome }),
        ...(d.crp !== undefined && { crp: d.crp }),
        ...(d.valorSessaoPadrao !== undefined && { valorSessaoPadrao: d.valorSessaoPadrao }),
        ...(d.duracaoPadraoMin !== undefined && { duracaoPadraoMin: d.duracaoPadraoMin }),
        ...(d.telefone !== undefined && { telefone: d.telefone }),
        ...(d.onboardingFeito !== undefined && { onboardingFeito: d.onboardingFeito }),
        ...(d.especialidade !== undefined && { especialidade: d.especialidade }),
        ...(d.registroProfissional !== undefined && { registroProfissional: d.registroProfissional }),
        ...(d.abordagemTeorica !== undefined && { abordagemTeorica: d.abordagemTeorica }),
        ...(d.horariosDisponiveis !== undefined && {
          horariosDisponiveis: d.horariosDisponiveis,
        }),
      },
      select: {
        id: true,
        nome: true,
        crp: true,
        onboardingFeito: true,
        valorSessaoPadrao: true,
        duracaoPadraoMin: true,
        especialidade: true,
        registroProfissional: true,
        abordagemTeorica: true,
      },
    });

    return NextResponse.json(profissional);
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao atualizar dados" },
      { status: 500 }
    );
  }
}
