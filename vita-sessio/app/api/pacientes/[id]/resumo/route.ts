import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import openai from "@/lib/openai";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id: pacienteId } = await params;

    const paciente = await prisma.paciente.findFirst({
      where: { id: pacienteId, profissionalId, arquivado: false },
      select: {
        nome: true,
        dataNascimento: true,
        anamnese: {
          select: {
            perfil: true,
            queixaPrincipal: true,
            historicoDoenca: true,
            historicoClinico: true,
            historicoFamiliar: true,
            habitosVida: true,
          },
        },
        prontuarios: {
          where: { sessao: { status: "realizada" } },
          orderBy: { criadoEm: "desc" },
          take: 20,
          select: {
            dados: true,
            avaliacao: true,
            plano: true,
            criadoEm: true,
          },
        },
      },
    });

    if (!paciente) {
      return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
    }

    const partes: string[] = [];

    if (paciente.dataNascimento) {
      const idade =
        new Date().getFullYear() - new Date(paciente.dataNascimento).getFullYear();
      partes.push(`Paciente: ${paciente.nome}, ${idade} anos`);
    } else {
      partes.push(`Paciente: ${paciente.nome}`);
    }

    if (paciente.anamnese) {
      const a = paciente.anamnese;
      partes.push("\n## Anamnese");
      if (a.queixaPrincipal) partes.push(`Queixa principal: ${a.queixaPrincipal}`);
      if (a.historicoDoenca) partes.push(`Histórico da doença: ${a.historicoDoenca}`);
      if (a.historicoClinico) partes.push(`Histórico clínico: ${a.historicoClinico}`);
      if (a.historicoFamiliar) partes.push(`Histórico familiar: ${a.historicoFamiliar}`);
      if (a.habitosVida) partes.push(`Hábitos de vida: ${a.habitosVida}`);
    }

    if (paciente.prontuarios.length > 0) {
      partes.push(`\n## Prontuários recentes (${paciente.prontuarios.length} sessões)`);
      for (const p of paciente.prontuarios) {
        const data = new Date(p.criadoEm).toLocaleDateString("pt-BR");
        partes.push(`\n### Sessão de ${data}`);
        if (p.dados) partes.push(`D: ${p.dados}`);
        if (p.avaliacao) partes.push(`A: ${p.avaliacao}`);
        if (p.plano) partes.push(`P: ${p.plano}`);
      }
    }

    const contexto = partes.join("\n");

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Você é um assistente clínico. Analise os dados do paciente e gere um resumo clínico conciso em português. Inclua: perfil do paciente, principais queixas, evolução clínica ao longo das sessões e pontos de atenção. Seja objetivo e use linguagem profissional. Máximo 400 palavras.`,
        },
        {
          role: "user",
          content: contexto,
        },
      ],
      max_tokens: 800,
      temperature: 0.3,
    });

    const resumo = completion.choices[0]?.message?.content ?? "";
    return NextResponse.json({ resumo });
  } catch (error) {
    console.error("[PACIENTE_RESUMO_POST] Erro:", error);
    return NextResponse.json({ erro: "Erro ao gerar resumo" }, { status: 500 });
  }
}
