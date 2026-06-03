import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { obterProfissionalId } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import openai from "@/lib/openai";
import { selecionarTemplatePrompt, selecionarPromptAbordagem } from "@/lib/templates-prontuario";

const esquema = z.object({
  transcricao: z.string().min(10, "Transcrição muito curta").max(50_000, "Transcrição muito longa"),
  sessaoId: z.string().uuid().optional(),
  abordagem: z.enum([
    "psicanalise",
    "tcc",
    "humanista",
    "gestalt",
    "sistemica",
    "transpessoal",
    "integrativa",
  ]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await req.json();
    const resultado = esquema.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { transcricao, sessaoId, abordagem } = resultado.data;

    const profissional = await prisma.profissional.findUnique({
      where: { id: profissionalId },
      select: { especialidade: true, abordagemTeorica: true },
    });

    const especialidade = profissional?.especialidade ?? "psicologia";
    const abordagemResolvida = abordagem ?? profissional?.abordagemTeorica ?? null;

    const promptBase = selecionarTemplatePrompt(especialidade);
    const promptAbordagem =
      especialidade === "psicologia" ? selecionarPromptAbordagem(abordagemResolvida) : "";

    const promptSistema = promptAbordagem
      ? `${promptBase}\n\n${promptAbordagem}`
      : promptBase;

    const resposta = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      temperature: 0.3,
      messages: [
        { role: "system", content: promptSistema },
        { role: "user", content: `Transcrição da sessão:\n\n${transcricao}` },
      ],
    });

    const conteudo = resposta.choices[0].message.content;
    if (!conteudo) {
      return NextResponse.json({ erro: "A IA não retornou resposta" }, { status: 500 });
    }

    const dap = JSON.parse(conteudo) as { dados?: string; avaliacao?: string; plano?: string };

    if (sessaoId && abordagemResolvida) {
      await prisma.prontuario.updateMany({
        where: { sessaoId, profissionalId },
        data: { abordagemUtilizada: abordagemResolvida },
      });
    }

    return NextResponse.json({
      dados: dap.dados ?? "",
      avaliacao: dap.avaliacao ?? "",
      plano: dap.plano ?? "",
      abordagemUtilizada: abordagemResolvida,
    });
  } catch (error) {
    console.error("Erro ao gerar resumo:", error);

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "insufficient_quota"
    ) {
      return NextResponse.json(
        { erro: "Quota da OpenAI excedida. Adicione créditos em platform.openai.com/account/billing." },
        { status: 402 }
      );
    }

    return NextResponse.json(
      { erro: "Erro interno ao gerar resumo com IA" },
      { status: 500 }
    );
  }
}
