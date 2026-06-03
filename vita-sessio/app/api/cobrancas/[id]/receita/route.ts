import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { gerarReceitaSaudePDF } from "@/lib/receita-saude";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const cobranca = await prisma.cobranca.findFirst({
      where: { id, profissionalId },
      include: {
        paciente: { select: { nome: true } },
        profissional: {
          select: {
            nome: true,
            especialidade: true,
            registroProfissional: true,
            crp: true,
          },
        },
        sessao: { select: { dataHora: true } },
      },
    });

    if (!cobranca) {
      return NextResponse.json({ erro: "Cobrança não encontrada" }, { status: 404 });
    }

    const registroProfissional =
      cobranca.profissional.registroProfissional || cobranca.profissional.crp;

    const pdfBuffer = await gerarReceitaSaudePDF({
      nomePaciente: cobranca.paciente.nome,
      nomeProfissional: cobranca.profissional.nome,
      especialidade: cobranca.profissional.especialidade,
      registroProfissional,
      dataHora: cobranca.sessao?.dataHora ?? cobranca.criadoEm,
      valor: parseFloat(String(cobranca.valor)),
    });

    const nomePacienteSlug = cobranca.paciente.nome
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="receita-${nomePacienteSlug}.pdf"`,
      },
    });
  } catch (error) {
    console.error("[COBRANCA_RECEITA_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro ao gerar receita" },
      { status: 500 }
    );
  }
}
