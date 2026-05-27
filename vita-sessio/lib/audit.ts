import { prisma } from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import { NextRequest } from "next/server";

interface ParametrosAudit {
  profissionalId: string;
  resourceType: string;
  resourceId: string;
  action: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export async function registrarAudit(params: ParametrosAudit): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        profissionalId: params.profissionalId,
        resourceType: params.resourceType,
        resourceId: params.resourceId,
        action: params.action,
        oldValues: params.oldValues ? (params.oldValues as Prisma.InputJsonValue) : undefined,
        newValues: params.newValues ? (params.newValues as Prisma.InputJsonValue) : undefined,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });
  } catch (erro) {
    console.error("[AUDIT] Erro ao registrar log:", erro);
  }
}

export function extrairIpUserAgent(req: NextRequest): {
  ipAddress: string | undefined;
  userAgent: string | undefined;
} {
  const forwarded = req.headers.get("x-forwarded-for");
  const ipAddress = forwarded ? forwarded.split(",")[0].trim() : undefined;
  const userAgent = req.headers.get("user-agent") ?? undefined;
  return { ipAddress, userAgent };
}
