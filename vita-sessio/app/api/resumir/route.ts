import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { obterProfissionalId } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import openai from "@/lib/openai";
import { selecionarTemplatePrompt } from "@/lib/templates-prontuario";

const esquema = z.object({
  transcricao: z.string().min(10, "Transcrição muito curta").max(50_000, "Transcrição muito longa"),
  modelo: z.enum(["DAP", "BIRP", "SOAP", "livre"]).default("DAP"),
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

    const { transcricao, modelo } = resultado.data;

    const profissional = await prisma.profissional.findUnique({
      where: { id: profissionalId },
      select: { especialidade: true },
    });

    const especialidade = profissional?.especialidade ?? "psicologia";

    const promptSistema = selecionarTemplatePrompt(especialidade, modelo);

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

    const json = JSON.parse(conteudo) as Record<string, string>;

    return NextResponse.json({
      dados: json.dados ?? "",
      avaliacao: json.avaliacao ?? "",
      plano: json.plano ?? "",
      comportamento: json.comportamento ?? "",
      intervencao: json.intervencao ?? "",
      resposta: json.resposta ?? "",
      subjetivo: json.subjetivo ?? "",
      objetivo: json.objetivo ?? "",
      evolucaoLivre: json.evolucaoLivre ?? "",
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
