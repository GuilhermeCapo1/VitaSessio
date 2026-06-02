import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { enviarEmailConfirmacaoSessao } from "@/lib/resend";

const esquemaNovaSessao = z.object({
  pacienteId: z.string().uuid("ID do paciente inválido"),
  dataHora: z.string().datetime("Data/hora inválida"),
  duracaoMin: z.number().int().min(10).max(240),
  valor: z.number().min(0),
  recorrencia: z.enum(["semanal", "quinzenal", "mensal"]).optional(),
  quantidadeSemanas: z.number().int().min(1).max(52).optional(),
});

function inicioSemanaAtual(): Date {
  const hoje = new Date();
  const diaSemana = hoje.getDay();
  const diasAteSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
  const segunda = new Date(hoje);
  segunda.setDate(hoje.getDate() + diasAteSegunda);
  segunda.setHours(0, 0, 0, 0);
  return segunda;
}

async function verificarConflito(
  profissionalId: string,
  dataHora: Date,
  duracaoMin: number
): Promise<boolean> {
  const novoFim = new Date(dataHora.getTime() + duracaoMin * 60_000);
  const limiteInferior = new Date(dataHora.getTime() - 240 * 60_000);

  const candidatos = await prisma.sessao.findMany({
    where: {
      profissionalId,
      arquivado: false,
      status: { notIn: ["cancelada", "falta"] },
      dataHora: { gte: limiteInferior, lt: novoFim },
    },
    select: { dataHora: true, duracaoMin: true },
  });

  return candidatos.some((s) => {
    const fim = new Date(s.dataHora.getTime() + s.duracaoMin * 60_000);
    return fim > dataHora;
  });
}

function gerarDatasRecorrencia(
  base: Date,
  recorrencia: "semanal" | "quinzenal" | "mensal",
  quantidade: number
): Date[] {
  const datas: Date[] = [];
  for (let i = 0; i < quantidade; i++) {
    const d = new Date(base);
    if (recorrencia === "semanal") {
      d.setDate(base.getDate() + i * 7);
    } else if (recorrencia === "quinzenal") {
      d.setDate(base.getDate() + i * 14);
    } else {
      d.setMonth(base.getMonth() + i);
    }
    datas.push(d);
  }
  return datas;
}

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const inicioParam = searchParams.get("inicio");
    const pacienteIdParam = searchParams.get("pacienteId");

    let sessoes;

    const incluirCobranca = searchParams.get("incluirCobranca") === "true";
    const fimParam = searchParams.get("fim");

    const includeBase = {
      paciente: { select: { id: true, nome: true } },
      ...(incluirCobranca
        ? {
            cobranca: {
              select: {
                id: true,
                status: true,
                valor: true,
                metodoPagamento: true,
                asaasCobrancaId: true,
                asaasPixQrCode: true,
                asaasPixQrCodeImagem: true,
                paidAt: true,
              },
            },
          }
        : {}),
    };

    if (pacienteIdParam) {
      sessoes = await prisma.sessao.findMany({
        where: { profissionalId, pacienteId: pacienteIdParam, arquivado: false },
        include: includeBase,
        orderBy: { dataHora: "desc" },
      });
    } else if (inicioParam && fimParam) {
      sessoes = await prisma.sessao.findMany({
        where: {
          profissionalId,
          arquivado: false,
          dataHora: { gte: new Date(inicioParam), lt: new Date(fimParam) },
        },
        include: includeBase,
        orderBy: { dataHora: "desc" },
      });
    } else {
      const inicioSemana = inicioParam ? new Date(inicioParam) : inicioSemanaAtual();
      const fimSemana = new Date(inicioSemana);
      fimSemana.setDate(fimSemana.getDate() + 7);

      sessoes = await prisma.sessao.findMany({
        where: {
          profissionalId,
          arquivado: false,
          dataHora: { gte: inicioSemana, lt: fimSemana },
        },
        include: includeBase,
        orderBy: { dataHora: "asc" },
      });
    }

    return NextResponse.json(sessoes);
  } catch (error) {
    console.error("[SESSOES_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao listar sessões" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await req.json();
    const resultado = esquemaNovaSessao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { pacienteId, dataHora, duracaoMin, valor, recorrencia, quantidadeSemanas } =
      resultado.data;

    const paciente = await prisma.paciente.findFirst({
      where: { id: pacienteId, profissionalId, arquivado: false },
      select: { id: true, nome: true, email: true },
    });
    if (!paciente) {
      return NextResponse.json(
        { erro: "Paciente não encontrado" },
        { status: 404 }
      );
    }

    // Sessão simples (sem recorrência)
    if (!recorrencia) {
      const novaDataHora = new Date(dataHora);
      const temConflito = await verificarConflito(profissionalId, novaDataHora, duracaoMin);

      if (temConflito) {
        return NextResponse.json(
          { erro: "Já existe uma sessão agendada nesse horário." },
          { status: 409 }
        );
      }

      const sessao = await prisma.sessao.create({
        data: {
          profissionalId,
          pacienteId,
          dataHora: novaDataHora,
          duracaoMin,
          valor,
          status: "agendada",
        },
        include: {
          paciente: { select: { nome: true, email: true } },
          profissional: { select: { nome: true } },
        },
      });

      if (sessao.paciente.email) {
        enviarEmailConfirmacaoSessao({
          emailPaciente: sessao.paciente.email,
          nomePaciente: sessao.paciente.nome,
          nomePsicologa: sessao.profissional.nome,
          dataHora: sessao.dataHora,
          duracaoMin: sessao.duracaoMin,
        }).catch(() => {
          // Falha no email não cancela o agendamento
        });
      }

      return NextResponse.json(sessao, { status: 201 });
    }

    // Sessões recorrentes
    const quantidade = quantidadeSemanas ?? 1;
    const grupoId = crypto.randomUUID();
    const baseDataHora = new Date(dataHora);
    const datas = gerarDatasRecorrencia(baseDataHora, recorrencia, quantidade);

    // Verificar conflitos para cada data (leituras antes de qualquer escrita)
    const datasLimpas: Date[] = [];
    const datasIgnoradas: string[] = [];

    for (const data of datas) {
      const temConflito = await verificarConflito(profissionalId, data, duracaoMin);
      if (temConflito) {
        datasIgnoradas.push(data.toISOString());
      } else {
        datasLimpas.push(data);
      }
    }

    if (datasLimpas.length === 0) {
      return NextResponse.json(
        {
          erro: "Todas as datas da recorrência têm conflito.",
          datasIgnoradas,
        },
        { status: 409 }
      );
    }

    // Criar todas as sessões limpas em transação atômica
    const sessoesCriadas = await prisma.$transaction(
      datasLimpas.map((data) =>
        prisma.sessao.create({
          data: {
            profissionalId,
            pacienteId,
            dataHora: data,
            duracaoMin,
            valor,
            status: "agendada",
            recorrencia,
            recorrenciaGrupoId: grupoId,
          },
        })
      )
    );

    // Enviar email de confirmação apenas para a primeira sessão
    if (paciente.email && sessoesCriadas.length > 0) {
      const profissional = await prisma.profissional.findUnique({
        where: { id: profissionalId },
        select: { nome: true },
      });
      if (profissional) {
        enviarEmailConfirmacaoSessao({
          emailPaciente: paciente.email,
          nomePaciente: paciente.nome,
          nomePsicologa: profissional.nome,
          dataHora: sessoesCriadas[0].dataHora,
          duracaoMin: sessoesCriadas[0].duracaoMin,
        }).catch(() => {});
      }
    }

    return NextResponse.json({ sessoes: sessoesCriadas, datasIgnoradas }, { status: 201 });
  } catch (error) {
    console.error("[SESSOES_POST] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao criar sessão" },
      { status: 500 }
    );
  }
}
