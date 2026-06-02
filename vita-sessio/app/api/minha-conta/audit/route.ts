import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const limiteParam = searchParams.get("limite");
    const limiteNum = limiteParam ? parseInt(limiteParam, 10) : 50;
    const limite = !isNaN(limiteNum) ? Math.min(Math.max(limiteNum, 1), 200) : 50;

    const logs = await prisma.auditLog.findMany({
      where: { profissionalId },
      select: {
        id: true,
        resourceType: true,
        resourceId: true,
        action: true,
        ipAddress: true,
        criadoEm: true,
      },
      orderBy: { criadoEm: "desc" },
      take: limite,
    });

    return NextResponse.json(logs);
  } catch (error) {
    console.error("[AUDIT_GET] Erro:", error);
    return NextResponse.json({ erro: "Erro ao buscar histórico" }, { status: 500 });
  }
}
