import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { registrarAudit, extrairIpUserAgent } from "@/lib/audit";
import { enviarEmailExclusaoConta } from "@/lib/resend";

const DIAS_CARENCIA = 30;

export async function DELETE(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const profissional = await prisma.profissional.findUnique({
      where: { id: profissionalId },
      select: { id: true, email: true, nome: true, agendadoParaExclusaoEm: true },
    });

    if (!profissional) {
      return NextResponse.json({ erro: "Conta não encontrada" }, { status: 404 });
    }

    if (profissional.agendadoParaExclusaoEm) {
      return NextResponse.json(
        { erro: "Exclusão já solicitada anteriormente.", agendadoParaExclusaoEm: profissional.agendadoParaExclusaoEm },
        { status: 409 }
      );
    }

    const dataExclusao = new Date();
    dataExclusao.setDate(dataExclusao.getDate() + DIAS_CARENCIA);

    await prisma.profissional.update({
      where: { id: profissionalId },
      data: { agendadoParaExclusaoEm: dataExclusao },
    });

    const { ipAddress, userAgent } = extrairIpUserAgent(req);
    await registrarAudit({
      profissionalId,
      resourceType: "conta",
      resourceId: profissionalId,
      action: "solicitar_exclusao",
      newValues: { agendadoParaExclusaoEm: dataExclusao.toISOString() },
      ipAddress,
      userAgent,
    });

    enviarEmailExclusaoConta({
      emailProfissional: profissional.email,
      nomeProfissional: profissional.nome,
      dataExclusao,
    }).catch((erro) => {
      console.error("[EXCLUIR_CONTA] Erro ao enviar e-mail:", erro);
    });

    return NextResponse.json({ agendadoParaExclusaoEm: dataExclusao });
  } catch (error) {
    console.error("[EXCLUIR_CONTA_DELETE] Erro:", error);
    return NextResponse.json({ erro: "Erro ao solicitar exclusão" }, { status: 500 });
  }
}
