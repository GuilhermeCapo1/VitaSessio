import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { obterProfissionalId } from "@/lib/auth-api";
import openai from "@/lib/openai";

const esquema = z.object({
  transcricao: z.string().min(10, "Transcrição muito curta").max(50_000, "Transcrição muito longa"),
});

const PROMPT_SISTEMA = `Você é um assistente especializado em psicologia clínica brasileiro.
Analise a transcrição de uma sessão de psicoterapia e preencha o prontuário no formato DAP.

Responda SOMENTE em JSON válido com estas três chaves:
- "dados": relato subjetivo do paciente — o que ele trouxe, relatou e sentiu durante a sessão
- "avaliacao": interpretação clínica do psicólogo — padrões observados, hipóteses, evolução terapêutica
- "plano": próximos passos — tarefas para o paciente, temas para a próxima sessão, encaminhamentos

Use linguagem técnica e profissional em português brasileiro.
Mantenha confidencialidade: não repita nomes reais que apareçam na transcrição.
Seja objetivo e conciso em cada campo.`;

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

    const { transcricao } = resultado.data;

    const resposta = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      temperature: 0.3,
      messages: [
        { role: "system", content: PROMPT_SISTEMA },
        { role: "user", content: `Transcrição da sessão:\n\n${transcricao}` },
      ],
    });

    const conteudo = resposta.choices[0].message.content;
    if (!conteudo) {
      return NextResponse.json({ erro: "A IA não retornou resposta" }, { status: 500 });
    }

    const dap = JSON.parse(conteudo) as { dados?: string; avaliacao?: string; plano?: string };

    return NextResponse.json({
      dados: dap.dados ?? "",
      avaliacao: dap.avaliacao ?? "",
      plano: dap.plano ?? "",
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
