import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { criarOuBuscarClienteAsaas, criarCobrancaPix } from "@/lib/asaas";

const esquemaCriacao = z.object({
  sessaoId: z.string().uuid("ID da sessão inválido"),
  pago: z.boolean().optional(), // true = marcar como pago manualmente (sem Asaas)
});

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const statusParam = searchParams.get("status");
    const inicioParam = searchParams.get("inicio");
    const mesParam = searchParams.get("mes"); // formato YYYY-MM

    let filtroData = {};
    if (mesParam) {
      const [ano, mes] = mesParam.split("-").map(Number);
      const inicio = new Date(ano, mes - 1, 1);
      const fim = new Date(ano, mes, 1);
      filtroData = { sessao: { dataHora: { gte: inicio, lt: fim } } };
    } else if (inicioParam) {
      const inicio = new Date(inicioParam);
      const fim = new Date(inicio);
      fim.setDate(fim.getDate() + 7);
      filtroData = { sessao: { dataHora: { gte: inicio, lt: fim } } };
    }

    const statusValidos = ["pendente", "pago", "cancelado"] as const;
    const statusFiltro = statusValidos.includes(statusParam as typeof statusValidos[number])
      ? statusParam
      : null;

    const cobrancas = await prisma.cobranca.findMany({
      where: {
        profissionalId,
        ...(statusFiltro ? { status: statusFiltro } : {}),
        ...filtroData,
      },
      select: {
        id: true,
        valor: true,
        status: true,
        metodoPagamento: true,
        asaasCobrancaId: true,
        asaasPixQrCode: true,
        asaasPixQrCodeImagem: true,
        paidAt: true,
        criadoEm: true,
        paciente: { select: { id: true, nome: true } },
        sessao: {
          select: {
            id: true,
            dataHora: true,
            duracaoMin: true,
            status: true,
          },
        },
      },
      orderBy: { criadoEm: "desc" },
    });

    return NextResponse.json(cobrancas);
  } catch (error) {
    console.error("[COBRANCAS_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao listar cobranças" },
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
    const resultado = esquemaCriacao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { sessaoId, pago } = resultado.data;

    const sessao = await prisma.sessao.findFirst({
      where: { id: sessaoId, profissionalId, arquivado: false },
      select: {
        id: true,
        valor: true,
        dataHora: true,
        pacienteId: true,
        paciente: {
          select: {
            id: true,
            nome: true,
            email: true,
            telefone: true,
            asaasClienteId: true,
          },
        },
      },
    });
    if (!sessao) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }

    // Idempotência: já existe cobrança para essa sessão?
    const existente = await prisma.cobranca.findUnique({
      where: { sessaoId },
    });
    if (existente) {
      return NextResponse.json(existente);
    }

    // Pagamento manual (sem PIX)
    if (pago) {
      const cobranca = await prisma.cobranca.create({
        data: {
          sessaoId,
          profissionalId,
          pacienteId: sessao.pacienteId,
          valor: sessao.valor,
          status: "pago",
          metodoPagamento: "manual",
          paidAt: new Date(),
        },
      });
      return NextResponse.json(cobranca, { status: 201 });
    }

    // Criar cobrança PIX via Asaas
    const valorNumerico = parseFloat(sessao.valor.toString());
    const dataFormatada = new Date(sessao.dataHora).toLocaleDateString("pt-BR");
    const descricao = `Sessão de psicologia — ${dataFormatada}`;

    // Buscar ou criar cliente no Asaas
    let asaasClienteId = sessao.paciente.asaasClienteId;
    if (!asaasClienteId) {
      asaasClienteId = await criarOuBuscarClienteAsaas(
        sessao.paciente.nome,
        sessao.paciente.email,
        sessao.paciente.telefone
      );
      await prisma.paciente.update({
        where: { id: sessao.pacienteId },
        data: { asaasClienteId },
      });
    }

    const { asaasCobrancaId, pixQrCode, pixQrCodeImagem } = await criarCobrancaPix(
      asaasClienteId,
      valorNumerico,
      descricao
    );

    const cobranca = await prisma.cobranca.create({
      data: {
        sessaoId,
        profissionalId,
        pacienteId: sessao.pacienteId,
        valor: sessao.valor,
        status: "pendente",
        metodoPagamento: "pix",
        asaasCobrancaId,
        asaasPixQrCode: pixQrCode,
        asaasPixQrCodeImagem: pixQrCodeImagem,
      },
    });

    return NextResponse.json(cobranca, { status: 201 });
  } catch (error) {
    console.error("[COBRANCAS_POST] Erro:", error);
    return NextResponse.json(
      { erro: "Erro ao criar cobrança. Tente novamente." },
      { status: 500 }
    );
  }
}
