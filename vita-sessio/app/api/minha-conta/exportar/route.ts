import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { registrarAudit, extrairIpUserAgent } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const [profissional, pacientes, sessoes] = await Promise.all([
      prisma.profissional.findUnique({
        where: { id: profissionalId },
        select: {
          id: true,
          email: true,
          nome: true,
          crp: true,
          telefone: true,
          valorSessaoPadrao: true,
          duracaoPadraoMin: true,
          onboardingFeito: true,
          criadoEm: true,
        },
      }),
      prisma.paciente.findMany({
        where: { profissionalId },
        select: {
          id: true,
          nome: true,
          email: true,
          telefone: true,
          dataNascimento: true,
          observacoes: true,
          arquivado: true,
          criadoEm: true,
        },
        orderBy: { criadoEm: "asc" },
      }),
      prisma.sessao.findMany({
        where: { profissionalId },
        select: {
          id: true,
          pacienteId: true,
          dataHora: true,
          duracaoMin: true,
          valor: true,
          status: true,
          arquivado: true,
          criadoEm: true,
        },
        orderBy: { dataHora: "asc" },
      }),
    ]);

    const { ipAddress, userAgent } = extrairIpUserAgent(req);
    await registrarAudit({
      profissionalId,
      resourceType: "conta",
      resourceId: profissionalId,
      action: "exportar_dados",
      ipAddress,
      userAgent,
    });

    const exportacao = {
      exportadoEm: new Date().toISOString(),
      profissional,
      pacientes,
      sessoes,
    };

    return new NextResponse(JSON.stringify(exportacao, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="vitasessio-dados-${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch (error) {
    console.error("[EXPORTAR_DADOS_GET] Erro:", error);
    return NextResponse.json({ erro: "Erro ao exportar dados" }, { status: 500 });
  }
}
