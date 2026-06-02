# Fase 1 Batch A — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar multi-especialidade, sessões recorrentes, contato de emergência, lembretes de consulta e lembretes de cobrança no VitaSessio.

**Architecture:** 4 migrations sequenciais expandem Profissional, Sessao, Paciente e Cobranca. 5 rotas de API são modificadas/criadas. 2 funções de email são adicionadas. 3 pontos de UI são atualizados cirurgicamente.

**Tech Stack:** Next.js 15 App Router, Prisma 6, Supabase, TypeScript, Zod, react-hook-form, Resend

---

## Mapa de arquivos

**Modificar:**
- `prisma/schema.prisma` — 4 adições de campos
- `app/api/profissionais/eu/route.ts` — expor especialidade + registroProfissional
- `app/api/sessoes/route.ts` — lógica de recorrência
- `app/api/pacientes/route.ts` — campos de emergência no POST
- `app/api/pacientes/[id]/route.ts` — campos de emergência no GET/PATCH
- `lib/resend.ts` — 2 novas funções de email
- `app/(dashboard)/onboarding/page.tsx` — seletor de especialidade
- `app/(dashboard)/(app)/agenda/ModalAgendamento.tsx` — toggle de recorrência
- `app/(dashboard)/(app)/pacientes/[id]/page.tsx` — card de informações adicionais
- `.env.example` — CRON_SECRET

**Criar:**
- `app/api/lembretes/route.ts` — cron de lembretes de consulta
- `app/api/lembretes-pagamento/route.ts` — cron de lembretes de cobrança

---

## Task 1: Migration 1 — especialidade + registroProfissional

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Passo 1: Adicionar campos ao modelo Profissional**

No `prisma/schema.prisma`, após a linha `consentimentoVersao String?`, adicionar:

```prisma
especialidade        String   @default("psicologia")
registroProfissional String?
```

O modelo Profissional completo deve ficar:

```prisma
model Profissional {
  id                       String    @id @default(uuid())
  email                    String    @unique
  nome                     String
  crp                      String
  telefone                 String?
  avatarUrl                String?
  valorSessaoPadrao        Decimal   @default(0) @db.Decimal(10, 2)
  duracaoPadraoMin         Int       @default(50)
  horariosDisponiveis      Json?
  onboardingFeito          Boolean   @default(false)
  agendadoParaExclusaoEm   DateTime?
  consentimentoAceitoEm    DateTime?
  consentimentoVersao      String?
  especialidade            String    @default("psicologia")
  registroProfissional     String?
  criadoEm                 DateTime  @default(now())
  atualizadoEm             DateTime  @updatedAt

  pacientes   Paciente[]
  sessoes     Sessao[]
  prontuarios Prontuario[]
  cobrancas   Cobranca[]
  auditLogs   AuditLog[]

  @@index([email])
}
```

- [ ] **Passo 2: Executar migration**

```bash
cd vita-sessio
npx prisma migrate dev --name add_especialidade_profissional
```

Saída esperada: `Your database is now in sync with your schema.`

---

## Task 2: Migration 2 — recorrência + lembrete na Sessao

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Passo 1: Adicionar campos ao modelo Sessao**

No `prisma/schema.prisma`, após a linha `audioUrl String?`, adicionar:

```prisma
recorrencia        String?
recorrenciaGrupoId String?
lembretEnviado     Boolean  @default(false)
```

O modelo Sessao completo deve ficar:

```prisma
model Sessao {
  id             String       @id @default(uuid())
  profissionalId String
  profissional   Profissional @relation(fields: [profissionalId], references: [id])
  pacienteId     String
  paciente       Paciente     @relation(fields: [pacienteId], references: [id])
  dataHora       DateTime
  duracaoMin     Int          @default(50)
  valor          Decimal      @db.Decimal(10, 2)
  status         String       @default("agendada")
  arquivado      Boolean      @default(false)
  audioUrl       String?
  recorrencia        String?
  recorrenciaGrupoId String?
  lembretEnviado     Boolean  @default(false)
  criadoEm       DateTime     @default(now())
  atualizadoEm   DateTime     @updatedAt

  prontuario Prontuario?
  cobranca   Cobranca?

  @@index([profissionalId])
  @@index([pacienteId])
  @@index([dataHora])
  @@index([status])
}
```

- [ ] **Passo 2: Executar migration**

```bash
npx prisma migrate dev --name add_recorrencia_lembrete_sessao
```

Saída esperada: `Your database is now in sync with your schema.`

---

## Task 3: Migration 3 — contato de emergência no Paciente

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Passo 1: Adicionar campos ao modelo Paciente**

No `prisma/schema.prisma`, após a linha `observacoes String?`, adicionar:

```prisma
contatoEmergenciaNome      String?
contatoEmergenciaTelefone  String?
contatoEmergenciaRelacao   String?
planoSaude                 String?
```

O modelo Paciente completo deve ficar:

```prisma
model Paciente {
  id             String       @id @default(uuid())
  profissionalId String
  profissional   Profissional @relation(fields: [profissionalId], references: [id])
  nome           String
  telefone       String?
  email          String?
  dataNascimento DateTime?
  observacoes    String?
  contatoEmergenciaNome      String?
  contatoEmergenciaTelefone  String?
  contatoEmergenciaRelacao   String?
  planoSaude                 String?
  arquivado      Boolean      @default(false)
  criadoEm       DateTime     @default(now())
  atualizadoEm   DateTime     @updatedAt

  asaasClienteId String?
  sessoes        Sessao[]
  prontuarios    Prontuario[]
  cobrancas      Cobranca[]

  @@index([profissionalId])
  @@index([nome])
}
```

- [ ] **Passo 2: Executar migration**

```bash
npx prisma migrate dev --name add_contato_emergencia_paciente
```

Saída esperada: `Your database is now in sync with your schema.`

---

## Task 4: Migration 4 — lembrete de pagamento na Cobranca

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Passo 1: Adicionar campo ao modelo Cobranca**

No `prisma/schema.prisma`, após a linha `paidAt DateTime?`, adicionar:

```prisma
lembretePagamentoEnviadoEm DateTime?
```

O modelo Cobranca completo deve ficar:

```prisma
model Cobranca {
  id                   String       @id @default(uuid())
  profissionalId       String
  profissional         Profissional @relation(fields: [profissionalId], references: [id])
  pacienteId           String
  paciente             Paciente     @relation(fields: [pacienteId], references: [id])
  sessaoId             String?      @unique
  sessao               Sessao?      @relation(fields: [sessaoId], references: [id])
  valor                Decimal      @db.Decimal(10, 2)
  status               String       @default("pendente")
  metodoPagamento      String?
  asaasCobrancaId      String?
  asaasPixQrCode       String?
  asaasPixQrCodeImagem String?
  paidAt               DateTime?
  lembretePagamentoEnviadoEm DateTime?
  criadoEm             DateTime     @default(now())
  atualizadoEm         DateTime     @updatedAt

  @@index([profissionalId])
  @@index([status])
}
```

- [ ] **Passo 2: Executar migration e regenerar cliente**

```bash
npx prisma migrate dev --name add_lembrete_pagamento
npx prisma generate
```

Saída esperada das duas: `Your database is now in sync with your schema.` e `Generated Prisma Client`.

---

## Task 5: API — profissionais/eu — novos campos

**Files:**
- Modify: `app/api/profissionais/eu/route.ts`

- [ ] **Passo 1: Substituir o arquivo completo**

Substituir o conteúdo de `app/api/profissionais/eu/route.ts` por:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { z } from "zod";

async function obterEmailAutenticado(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get("authorization");
  const tokenHeader = authHeader?.replace("Bearer ", "");
  if (tokenHeader) {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(tokenHeader);
    if (!error && user?.email) return user.email;
  }

  const listaCookies = await cookies();
  const tokenCookie = listaCookies.getAll().find(
    (c) => c.name.includes("auth-token") || c.name === "sb-access-token"
  );
  if (!tokenCookie) return null;

  let tokenAcesso: string;
  try {
    const tokenParseado: unknown = JSON.parse(tokenCookie.value);
    if (Array.isArray(tokenParseado)) {
      tokenAcesso = tokenParseado[0] as string;
    } else if (
      typeof tokenParseado === "object" &&
      tokenParseado !== null &&
      "access_token" in tokenParseado
    ) {
      tokenAcesso = (tokenParseado as { access_token: string }).access_token;
    } else {
      tokenAcesso = tokenCookie.value;
    }
  } catch {
    tokenAcesso = tokenCookie.value;
  }

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(tokenAcesso);
  if (error || !user?.email) return null;
  return user.email;
}

export async function GET(req: NextRequest) {
  try {
    const email = await obterEmailAutenticado(req);
    if (!email) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const profissional = await prisma.profissional.findUnique({
      where: { email },
      select: {
        id: true,
        nome: true,
        crp: true,
        email: true,
        telefone: true,
        onboardingFeito: true,
        valorSessaoPadrao: true,
        duracaoPadraoMin: true,
        horariosDisponiveis: true,
        especialidade: true,
        registroProfissional: true,
      },
    });

    if (!profissional) {
      return NextResponse.json(
        { erro: "Profissional não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(profissional);
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao buscar dados" },
      { status: 500 }
    );
  }
}

const especialidadesValidas = z.enum([
  "psicologia",
  "fisioterapia",
  "nutricao",
  "fonoaudiologia",
  "terapia_ocupacional",
  "outro",
]);

const esquemaAtualizacao = z.object({
  nome: z.string().min(3).optional(),
  crp: z.string().regex(/^\d{2}\/\d{5,6}$/).optional(),
  valorSessaoPadrao: z.number().min(0).optional(),
  duracaoPadraoMin: z.number().min(10).max(240).optional(),
  telefone: z.string().optional(),
  onboardingFeito: z.boolean().optional(),
  especialidade: especialidadesValidas.optional(),
  registroProfissional: z.string().optional(),
  horariosDisponiveis: z
    .object({
      dias: z.array(z.string()),
      horarioInicio: z.string(),
      horarioFim: z.string(),
    })
    .optional(),
});

export async function PATCH(requisicao: NextRequest) {
  try {
    const email = await obterEmailAutenticado(requisicao);
    if (!email) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await requisicao.json();
    const resultado = esquemaAtualizacao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const d = resultado.data;

    const profissional = await prisma.profissional.update({
      where: { email },
      data: {
        ...(d.nome !== undefined && { nome: d.nome }),
        ...(d.crp !== undefined && { crp: d.crp }),
        ...(d.valorSessaoPadrao !== undefined && { valorSessaoPadrao: d.valorSessaoPadrao }),
        ...(d.duracaoPadraoMin !== undefined && { duracaoPadraoMin: d.duracaoPadraoMin }),
        ...(d.telefone !== undefined && { telefone: d.telefone }),
        ...(d.onboardingFeito !== undefined && { onboardingFeito: d.onboardingFeito }),
        ...(d.especialidade !== undefined && { especialidade: d.especialidade }),
        ...(d.registroProfissional !== undefined && { registroProfissional: d.registroProfissional }),
        ...(d.horariosDisponiveis !== undefined && {
          horariosDisponiveis: d.horariosDisponiveis,
        }),
      },
      select: {
        id: true,
        nome: true,
        crp: true,
        onboardingFeito: true,
        valorSessaoPadrao: true,
        duracaoPadraoMin: true,
        especialidade: true,
        registroProfissional: true,
      },
    });

    return NextResponse.json(profissional);
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao atualizar dados" },
      { status: 500 }
    );
  }
}
```

- [ ] **Passo 2: Verificar tipos**

```bash
npx tsc --noEmit 2>&1 | head -20
```

Saída esperada: sem erros relacionados a este arquivo.

---

## Task 6: API — sessoes — lógica de recorrência

**Files:**
- Modify: `app/api/sessoes/route.ts`

- [ ] **Passo 1: Substituir o arquivo completo**

Substituir o conteúdo de `app/api/sessoes/route.ts` por:

```typescript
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
```

- [ ] **Passo 2: Verificar tipos**

```bash
npx tsc --noEmit 2>&1 | head -20
```

Saída esperada: sem erros.

---

## Task 7: API — pacientes — campos de emergência

**Files:**
- Modify: `app/api/pacientes/route.ts`
- Modify: `app/api/pacientes/[id]/route.ts`

- [ ] **Passo 1: Atualizar pacientes/route.ts**

Substituir o conteúdo de `app/api/pacientes/route.ts` por:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { registrarAudit, extrairIpUserAgent } from "@/lib/audit";

const esquemaNovoPaciente = z.object({
  nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  telefone: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  dataNascimento: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const data = new Date(val);
        return !isNaN(data.getTime()) && data < new Date();
      },
      { message: "Data de nascimento inválida" }
    ),
  observacoes: z.string().optional(),
  contatoEmergenciaNome: z.string().optional(),
  contatoEmergenciaTelefone: z.string().optional(),
  contatoEmergenciaRelacao: z.string().optional(),
  planoSaude: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const q = searchParams.get("q")?.trim();

    const pacientes = await prisma.paciente.findMany({
      where: {
        profissionalId,
        arquivado: false,
        ...(q ? { nome: { contains: q, mode: "insensitive" } } : {}),
      },
      select: {
        id: true,
        nome: true,
        telefone: true,
        email: true,
        dataNascimento: true,
        criadoEm: true,
      },
      orderBy: { nome: "asc" },
    });

    return NextResponse.json(pacientes);
  } catch (error) {
    console.error("[PACIENTES_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao listar pacientes" },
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
    const resultado = esquemaNovoPaciente.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const {
      nome,
      telefone,
      email,
      dataNascimento,
      observacoes,
      contatoEmergenciaNome,
      contatoEmergenciaTelefone,
      contatoEmergenciaRelacao,
      planoSaude,
    } = resultado.data;

    const paciente = await prisma.paciente.create({
      data: {
        profissionalId,
        nome,
        telefone: telefone || null,
        email: email || null,
        dataNascimento: dataNascimento ? new Date(dataNascimento) : null,
        observacoes: observacoes || null,
        contatoEmergenciaNome: contatoEmergenciaNome || null,
        contatoEmergenciaTelefone: contatoEmergenciaTelefone || null,
        contatoEmergenciaRelacao: contatoEmergenciaRelacao || null,
        planoSaude: planoSaude || null,
      },
    });

    const { ipAddress, userAgent } = extrairIpUserAgent(req);
    await registrarAudit({
      profissionalId,
      resourceType: "paciente",
      resourceId: paciente.id,
      action: "criar",
      newValues: { nome: paciente.nome, email: paciente.email, criadoEm: paciente.criadoEm },
      ipAddress,
      userAgent,
    });

    return NextResponse.json(paciente, { status: 201 });
  } catch (error) {
    console.error("[PACIENTES_POST] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao cadastrar paciente" },
      { status: 500 }
    );
  }
}
```

- [ ] **Passo 2: Atualizar pacientes/[id]/route.ts**

No arquivo `app/api/pacientes/[id]/route.ts`:

**2a) Atualizar `esquemaEdicao`** (linha 7–13) para incluir os novos campos:

```typescript
const esquemaEdicao = z.object({
  nome: z.string().min(2).optional(),
  telefone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  dataNascimento: z.string().optional(),
  observacoes: z.string().optional(),
  contatoEmergenciaNome: z.string().optional(),
  contatoEmergenciaTelefone: z.string().optional(),
  contatoEmergenciaRelacao: z.string().optional(),
  planoSaude: z.string().optional(),
});
```

**2b) Atualizar o GET** para incluir os novos campos no select (dentro do `prisma.paciente.findFirst`):

```typescript
const paciente = await prisma.paciente.findFirst({
  where: { id, profissionalId, arquivado: false },
  select: {
    id: true,
    nome: true,
    telefone: true,
    email: true,
    dataNascimento: true,
    observacoes: true,
    contatoEmergenciaNome: true,
    contatoEmergenciaTelefone: true,
    contatoEmergenciaRelacao: true,
    planoSaude: true,
    criadoEm: true,
    atualizadoEm: true,
  },
});
```

**2c) Atualizar o PATCH** para incluir os novos campos na desestruturação e no `prisma.paciente.update`:

Após `const d = resultado.data;` no PATCH, o update deve ser:

```typescript
const paciente = await prisma.paciente.update({
  where: { id },
  data: {
    ...(d.nome !== undefined && { nome: d.nome }),
    ...(d.telefone !== undefined && { telefone: d.telefone || null }),
    ...(d.email !== undefined && { email: d.email || null }),
    ...(d.dataNascimento !== undefined && {
      dataNascimento: d.dataNascimento ? new Date(d.dataNascimento) : null,
    }),
    ...(d.observacoes !== undefined && { observacoes: d.observacoes || null }),
    ...(d.contatoEmergenciaNome !== undefined && {
      contatoEmergenciaNome: d.contatoEmergenciaNome || null,
    }),
    ...(d.contatoEmergenciaTelefone !== undefined && {
      contatoEmergenciaTelefone: d.contatoEmergenciaTelefone || null,
    }),
    ...(d.contatoEmergenciaRelacao !== undefined && {
      contatoEmergenciaRelacao: d.contatoEmergenciaRelacao || null,
    }),
    ...(d.planoSaude !== undefined && { planoSaude: d.planoSaude || null }),
  },
});
```

---

## Task 8: Email — enviarLembreteConsulta e enviarLembretePagamento

**Files:**
- Modify: `lib/resend.ts`

- [ ] **Passo 1: Adicionar as duas funções ao final de `lib/resend.ts`**

Adicionar após a última função existente (`enviarEmailConfirmacaoPagamento`):

```typescript
export async function enviarLembreteConsulta({
  emailPaciente,
  nomePaciente,
  nomeProfissional,
  dataHora,
  duracaoMin,
}: {
  emailPaciente: string;
  nomePaciente: string;
  nomeProfissional: string;
  dataHora: Date;
  duracaoMin: number;
}): Promise<void> {
  const dataFormatada = dataHora.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
  const horaFormatada = dataHora.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><title>Lembrete de consulta</title></head>
<body style="font-family:'Helvetica Neue',Arial,sans-serif;background:#f7f4f2;margin:0;padding:32px 16px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;border:1px solid #d4c5c0;">
    <div style="background:#1e2a3a;padding:24px 32px;">
      <p style="color:#f7f4f2;font-size:18px;margin:0;font-weight:600;letter-spacing:0.5px;">Vita Sessio</p>
    </div>
    <div style="padding:32px;">
      <h1 style="color:#1e2a3a;font-size:20px;margin:0 0 6px 0;font-weight:600;">Lembrete de consulta</h1>
      <p style="color:#7a6e6a;font-size:14px;margin:0 0 24px 0;">Olá, ${nomePaciente}! Você tem uma consulta amanhã.</p>
      <div style="background:#f7f4f2;border-radius:6px;padding:20px;margin-bottom:24px;">
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Profissional:</strong> ${nomeProfissional}</p>
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Data:</strong> ${dataFormatada}</p>
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Horário:</strong> ${horaFormatada}</p>
        <p style="margin:0;color:#1e2a3a;font-size:13px;"><strong>Duração:</strong> ${duracaoMin} minutos</p>
      </div>
      <p style="color:#7a6e6a;font-size:13px;line-height:1.6;margin:0;">
        Caso precise cancelar ou reagendar, entre em contato com antecedência.
      </p>
    </div>
    <div style="border-top:1px solid #d4c5c0;padding:14px 32px;text-align:center;">
      <p style="color:#b0a8a4;font-size:11px;margin:0;">Vita Sessio — Plataforma de gestão clínica</p>
    </div>
  </div>
</body>
</html>`;

  await resend.emails.send({
    from: process.env.RESEND_EMAIL_REMETENTE ?? "noreply@vitasessio.com.br",
    to: emailPaciente,
    subject: `Lembrete de consulta — amanhã às ${horaFormatada}`,
    html,
  });
}

export async function enviarLembretePagamento({
  emailProfissional,
  nomeProfissional,
  nomePaciente,
  dataHoraSessao,
  valor,
}: {
  emailProfissional: string;
  nomeProfissional: string;
  nomePaciente: string;
  dataHoraSessao: Date;
  valor: number;
}): Promise<void> {
  const dataFormatada = dataHoraSessao.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });
  const valorFormatado = valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><title>Cobrança em atraso</title></head>
<body style="font-family:'Helvetica Neue',Arial,sans-serif;background:#f7f4f2;margin:0;padding:32px 16px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;border:1px solid #d4c5c0;">
    <div style="background:#1e2a3a;padding:24px 32px;">
      <p style="color:#f7f4f2;font-size:18px;margin:0;font-weight:600;letter-spacing:0.5px;">Vita Sessio</p>
    </div>
    <div style="padding:32px;">
      <h1 style="color:#1e2a3a;font-size:20px;margin:0 0 6px 0;font-weight:600;">Cobrança em atraso</h1>
      <p style="color:#7a6e6a;font-size:14px;margin:0 0 24px 0;">Olá, ${nomeProfissional}!</p>
      <div style="background:#fff8f0;border-radius:6px;padding:20px;margin-bottom:24px;border-left:3px solid #e07b39;">
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Paciente:</strong> ${nomePaciente}</p>
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Sessão:</strong> ${dataFormatada}</p>
        <p style="margin:0;color:#e07b39;font-size:16px;font-weight:600;">${valorFormatado} pendente</p>
      </div>
      <p style="color:#7a6e6a;font-size:13px;line-height:1.6;margin:0;">
        Acesse o Vita Sessio para registrar o pagamento ou enviar um novo link de cobrança.
      </p>
    </div>
    <div style="border-top:1px solid #d4c5c0;padding:14px 32px;text-align:center;">
      <p style="color:#b0a8a4;font-size:11px;margin:0;">Vita Sessio — Plataforma de gestão clínica</p>
    </div>
  </div>
</body>
</html>`;

  await resend.emails.send({
    from: process.env.RESEND_EMAIL_REMETENTE ?? "noreply@vitasessio.com.br",
    to: emailProfissional,
    subject: `Cobrança em atraso — ${nomePaciente}`,
    html,
  });
}
```

---

## Task 9: API — /api/lembretes (cron de consultas)

**Files:**
- Create: `app/api/lembretes/route.ts`

- [ ] **Passo 1: Criar o arquivo**

Criar `app/api/lembretes/route.ts` com:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enviarLembreteConsulta } from "@/lib/resend";

export async function GET(req: NextRequest) {
  const segredo = req.headers.get("x-cron-secret");
  if (!segredo || segredo !== process.env.CRON_SECRET) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const agora = new Date();
    const janela23h = new Date(agora.getTime() + 23 * 60 * 60 * 1000);
    const janela25h = new Date(agora.getTime() + 25 * 60 * 60 * 1000);

    const sessoes = await prisma.sessao.findMany({
      where: {
        status: "agendada",
        lembretEnviado: false,
        dataHora: { gte: janela23h, lte: janela25h },
      },
      include: {
        paciente: { select: { nome: true, email: true } },
        profissional: { select: { nome: true } },
      },
    });

    let enviados = 0;
    let ignorados = 0;

    for (const sessao of sessoes) {
      if (!sessao.paciente.email) {
        ignorados++;
        await prisma.sessao.update({
          where: { id: sessao.id },
          data: { lembretEnviado: true },
        });
        continue;
      }

      try {
        await enviarLembreteConsulta({
          emailPaciente: sessao.paciente.email,
          nomePaciente: sessao.paciente.nome,
          nomeProfissional: sessao.profissional.nome,
          dataHora: sessao.dataHora,
          duracaoMin: sessao.duracaoMin,
        });
        enviados++;
      } catch (erroEmail) {
        console.error(`[LEMBRETES] Falha ao enviar para sessão ${sessao.id}:`, erroEmail);
        ignorados++;
      }

      await prisma.sessao.update({
        where: { id: sessao.id },
        data: { lembretEnviado: true },
      });
    }

    return NextResponse.json({ enviados, ignorados });
  } catch (error) {
    console.error("[LEMBRETES_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao processar lembretes" },
      { status: 500 }
    );
  }
}
```

---

## Task 10: API — /api/lembretes-pagamento (cron de cobranças)

**Files:**
- Create: `app/api/lembretes-pagamento/route.ts`

- [ ] **Passo 1: Criar o arquivo**

Criar `app/api/lembretes-pagamento/route.ts` com:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enviarLembretePagamento } from "@/lib/resend";

export async function GET(req: NextRequest) {
  const segredo = req.headers.get("x-cron-secret");
  if (!segredo || segredo !== process.env.CRON_SECRET) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const agora = new Date();
    const tresDiasAtras = new Date(agora.getTime() - 3 * 24 * 60 * 60 * 1000);

    const cobrancas = await prisma.cobranca.findMany({
      where: {
        status: "pendente",
        lembretePagamentoEnviadoEm: null,
        criadoEm: { lt: tresDiasAtras },
      },
      include: {
        profissional: { select: { email: true, nome: true } },
        paciente: { select: { nome: true } },
        sessao: { select: { dataHora: true, valor: true } },
      },
    });

    let enviados = 0;

    for (const cobranca of cobrancas) {
      try {
        await enviarLembretePagamento({
          emailProfissional: cobranca.profissional.email,
          nomeProfissional: cobranca.profissional.nome,
          nomePaciente: cobranca.paciente.nome,
          dataHoraSessao: cobranca.sessao?.dataHora ?? cobranca.criadoEm,
          valor: parseFloat(cobranca.valor.toString()),
        });
        enviados++;
      } catch (erroEmail) {
        console.error(`[LEMBRETES_PAG] Falha ao enviar para cobrança ${cobranca.id}:`, erroEmail);
      }

      await prisma.cobranca.update({
        where: { id: cobranca.id },
        data: { lembretePagamentoEnviadoEm: new Date() },
      });
    }

    return NextResponse.json({ enviados });
  } catch (error) {
    console.error("[LEMBRETES_PAG_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao processar lembretes de pagamento" },
      { status: 500 }
    );
  }
}
```

---

## Task 11: UI — Onboarding — seletor de especialidade

**Files:**
- Modify: `app/(dashboard)/onboarding/page.tsx`

- [ ] **Passo 1: Adicionar campos de especialidade e registro ao onboarding**

No arquivo `app/(dashboard)/onboarding/page.tsx`:

**1a) Adicionar `especialidade` e `registroProfissional` ao esquema Zod:**

Substituir:
```typescript
const esquemaOnboarding = z.object({
  valorSessaoPadrao: z
    .string()
    .min(1, "Informe o valor da sessão")
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) >= 0, "Valor inválido"),
  duracaoPadraoMin: z
    .string()
    .min(1, "Informe a duração")
    .refine(
      (v) => !isNaN(parseInt(v)) && parseInt(v) >= 10 && parseInt(v) <= 240,
      "Duração deve ser entre 10 e 240 minutos"
    ),
});
```

Por:
```typescript
const ESPECIALIDADES = [
  { valor: "psicologia", rotulo: "Psicologia", registro: "CRP" },
  { valor: "fisioterapia", rotulo: "Fisioterapia", registro: "CREFITO" },
  { valor: "nutricao", rotulo: "Nutrição", registro: "CRN" },
  { valor: "fonoaudiologia", rotulo: "Fonoaudiologia", registro: "CRFa" },
  { valor: "terapia_ocupacional", rotulo: "Terapia Ocupacional", registro: "CREFTO" },
  { valor: "outro", rotulo: "Outro", registro: "Registro" },
] as const;

type ValorEspecialidade = (typeof ESPECIALIDADES)[number]["valor"];

const esquemaOnboarding = z.object({
  especialidade: z.enum(
    ESPECIALIDADES.map((e) => e.valor) as [ValorEspecialidade, ...ValorEspecialidade[]]
  ),
  registroProfissional: z.string().min(1, "Informe seu número de registro"),
  valorSessaoPadrao: z
    .string()
    .min(1, "Informe o valor da sessão")
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) >= 0, "Valor inválido"),
  duracaoPadraoMin: z
    .string()
    .min(1, "Informe a duração")
    .refine(
      (v) => !isNaN(parseInt(v)) && parseInt(v) >= 10 && parseInt(v) <= 240,
      "Duração deve ser entre 10 e 240 minutos"
    ),
});
```

**1b) Atualizar `DadosOnboarding`, `useForm` default values e o submit:**

```typescript
type DadosOnboarding = z.infer<typeof esquemaOnboarding>;
```

No `useForm`, atualizar `defaultValues`:
```typescript
defaultValues: {
  especialidade: "psicologia",
  registroProfissional: "",
  valorSessaoPadrao: "150",
  duracaoPadraoMin: "50",
},
```

Na função `aoSubmeter`, adicionar `especialidade` e `registroProfissional` ao body do PATCH:
```typescript
async function aoSubmeter(dados: DadosOnboarding) {
  setCarregando(true);
  setErroServidor(null);

  const authHeaders = await obterHeadersAuth();

  const resposta = await fetch("/api/profissionais/eu", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
    },
    body: JSON.stringify({
      especialidade: dados.especialidade,
      registroProfissional: dados.registroProfissional,
      valorSessaoPadrao: parseFloat(dados.valorSessaoPadrao),
      duracaoPadraoMin: parseInt(dados.duracaoPadraoMin),
      horariosDisponiveis: {
        horarioInicio,
        horarioFim,
        dias: diasSelecionados,
      },
      onboardingFeito: true,
    }),
  });

  if (!resposta.ok) {
    setErroServidor("Erro ao salvar. Tente novamente.");
    setCarregando(false);
    return;
  }

  roteador.push("/dashboard");
}
```

**1c) Adicionar os campos de UI ao formulário** (inserir antes do campo `valorSessaoPadrao`):

Localizar no JSX o início do formulário e adicionar antes do campo de valor da sessão:

```tsx
{/* Especialidade */}
<div className="space-y-1.5">
  <Label className="text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60">
    Especialidade
  </Label>
  <select
    className="h-10 w-full border border-[#D4C5C0] bg-white rounded-md px-3 text-sm text-[#1E2A3A] focus:outline-none focus:border-[#C9847A] transition-colors"
    {...register("especialidade")}
  >
    {ESPECIALIDADES.map((e) => (
      <option key={e.valor} value={e.valor}>
        {e.rotulo}
      </option>
    ))}
  </select>
  {errors.especialidade && (
    <p className="text-sm text-[#C0392B] flex items-center gap-1">
      <AlertCircle size={13} />
      {errors.especialidade.message}
    </p>
  )}
</div>

{/* Registro profissional (label dinâmico) */}
<div className="space-y-1.5">
  <Label className="text-xs font-medium tracking-widest uppercase text-[#1E2A3A]/60">
    {ESPECIALIDADES.find((e) => e.valor === watch("especialidade"))?.registro ?? "Registro"}
  </Label>
  <Input
    type="text"
    placeholder="Número de registro"
    className="h-10 border border-[#D4C5C0] bg-white rounded-md focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:border-[#C9847A] transition-all duration-200"
    {...register("registroProfissional")}
  />
  {errors.registroProfissional && (
    <p className="text-sm text-[#C0392B] flex items-center gap-1">
      <AlertCircle size={13} />
      {errors.registroProfissional.message}
    </p>
  )}
</div>
```

**Importante:** Para que `watch` funcione, importar `watch` do `useForm`:
```typescript
const {
  register,
  handleSubmit,
  watch,
  formState: { errors },
} = useForm<DadosOnboarding>({ ... });
```

---

## Task 12: UI — ModalAgendamento — toggle de recorrência

**Files:**
- Modify: `app/(dashboard)/(app)/agenda/ModalAgendamento.tsx`

- [ ] **Passo 1: Adicionar estado de recorrência**

Após a linha `const [carregando, setCarregando] = useState(false);`, adicionar:

```typescript
const [recorrenciaAtiva, setRecorrenciaAtiva] = useState(false);
const [recorrencia, setRecorrencia] = useState<"semanal" | "quinzenal" | "mensal">("semanal");
const [quantidadeSemanas, setQuantidadeSemanas] = useState(4);
const [datasIgnoradas, setDatasIgnoradas] = useState<string[]>([]);
```

- [ ] **Passo 2: Resetar estado ao abrir**

No `useEffect` que trata `!aberto`, adicionar no início:
```typescript
if (!aberto) {
  setRecorrenciaAtiva(false);
  setDatasIgnoradas([]);
  return;
}
```

- [ ] **Passo 3: Atualizar `aoSubmeter` para enviar recorrência**

Substituir o bloco de construção do `corpo` e o `fetch` dentro de `aoSubmeter`:

```typescript
async function aoSubmeter(dados: DadosForm) {
  setCarregando(true);
  setErroServidor(null);
  setDatasIgnoradas([]);

  const authHeaders = await obterHeadersAuth();

  const dataHoraISO = new Date(`${dados.data}T${dados.hora}:00`).toISOString();
  const corpo: Record<string, unknown> = {
    pacienteId: dados.pacienteId,
    dataHora: dataHoraISO,
    duracaoMin: parseInt(dados.duracaoMin),
    valor: parseFloat(dados.valor),
  };

  if (!modoEdicao && recorrenciaAtiva) {
    corpo.recorrencia = recorrencia;
    corpo.quantidadeSemanas = quantidadeSemanas;
  }

  const url = modoEdicao ? `/api/sessoes/${sessaoParaEditar!.id}` : "/api/sessoes";
  const metodo = modoEdicao ? "PATCH" : "POST";

  const resp = await fetch(url, {
    method: metodo,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
    },
    body: JSON.stringify(corpo),
  });

  if (!resp.ok) {
    const erro = await resp.json().catch(() => ({}));
    setErroServidor(erro.erro ?? "Erro ao salvar sessão.");
    setCarregando(false);
    return;
  }

  const dados_resposta = await resp.json();

  // Sessão recorrente: exibir datas ignoradas antes de fechar
  if (recorrenciaAtiva && dados_resposta.datasIgnoradas?.length > 0) {
    setDatasIgnoradas(dados_resposta.datasIgnoradas as string[]);
    onSalvo();
    setCarregando(false);
    return; // mantém o modal aberto para mostrar o aviso
  }

  onSalvo();
  onFechar();
  setCarregando(false);
}
```

- [ ] **Passo 4: Adicionar UI do toggle no JSX**

No JSX, após o bloco `{/* Duração e Valor */}` e antes da exibição de erros, inserir:

```tsx
{/* Recorrência — apenas para novos agendamentos */}
{!modoEdicao && (
  <div className="space-y-3 pt-1">
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => setRecorrenciaAtiva((v) => !v)}
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
          recorrenciaAtiva ? "bg-[#C9847A]" : "bg-[#D4C5C0]"
        }`}
        aria-label="Ativar repetição"
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
            recorrenciaAtiva ? "translate-x-4" : "translate-x-1"
          }`}
        />
      </button>
      <span className={labelClass}>Repetir</span>
    </div>

    {recorrenciaAtiva && (
      <div className="grid grid-cols-2 gap-3 pl-1">
        <div className="space-y-1.5">
          <Label className={labelClass}>Frequência</Label>
          <select
            value={recorrencia}
            onChange={(e) =>
              setRecorrencia(e.target.value as "semanal" | "quinzenal" | "mensal")
            }
            className={`${inputClass} text-sm`}
          >
            <option value="semanal">Semanal</option>
            <option value="quinzenal">Quinzenal</option>
            <option value="mensal">Mensal</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label className={labelClass}>
            {recorrencia === "mensal" ? "Meses" : "Semanas"}
          </Label>
          <input
            type="number"
            min={1}
            max={52}
            value={quantidadeSemanas}
            onChange={(e) => setQuantidadeSemanas(Math.min(52, Math.max(1, parseInt(e.target.value) || 1)))}
            className={`${inputClass} w-full px-3 text-sm`}
          />
        </div>
      </div>
    )}
  </div>
)}

{/* Aviso de datas ignoradas */}
{datasIgnoradas.length > 0 && (
  <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-xs text-amber-800">
    <p className="font-medium mb-1">
      {datasIgnoradas.length} data(s) ignorada(s) por conflito:
    </p>
    <ul className="space-y-0.5">
      {datasIgnoradas.map((d) => (
        <li key={d}>
          {new Date(d).toLocaleDateString("pt-BR", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </li>
      ))}
    </ul>
    <button
      type="button"
      onClick={onFechar}
      className="mt-2 text-amber-700 underline text-xs"
    >
      Fechar
    </button>
  </div>
)}
```

---

## Task 13: UI — pacientes/[id]/page — informações adicionais

**Files:**
- Modify: `app/(dashboard)/(app)/pacientes/[id]/page.tsx`

- [ ] **Passo 1: Atualizar o tipo `Paciente`**

Substituir a definição do tipo `Paciente` (linhas 17–25):

```typescript
type Paciente = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  dataNascimento: string | null;
  observacoes: string | null;
  contatoEmergenciaNome: string | null;
  contatoEmergenciaTelefone: string | null;
  contatoEmergenciaRelacao: string | null;
  planoSaude: string | null;
  criadoEm: string;
};
```

- [ ] **Passo 2: Adicionar estados para edição inline**

Após a linha `const [arquivando, setArquivando] = useState(false);`, adicionar:

```typescript
const [editandoInfo, setEditandoInfo] = useState(false);
const [salvandoInfo, setSalvandoInfo] = useState(false);
const [dadosEmergencia, setDadosEmergencia] = useState({
  contatoEmergenciaNome: "",
  contatoEmergenciaTelefone: "",
  contatoEmergenciaRelacao: "",
  planoSaude: "",
});
```

- [ ] **Passo 3: Sincronizar estado ao carregar o paciente**

Após `setPaciente(await respPaciente.json())`, adicionar:

```typescript
const p = await respPaciente.json();
setPaciente(p);
setDadosEmergencia({
  contatoEmergenciaNome: p.contatoEmergenciaNome ?? "",
  contatoEmergenciaTelefone: p.contatoEmergenciaTelefone ?? "",
  contatoEmergenciaRelacao: p.contatoEmergenciaRelacao ?? "",
  planoSaude: p.planoSaude ?? "",
});
```

(Remover o `setPaciente(await respPaciente.json())` original e substituir por este bloco.)

- [ ] **Passo 4: Adicionar função `aoSalvarInfoAdicionais`**

Após a função `aoArquivar`, adicionar:

```typescript
async function aoSalvarInfoAdicionais() {
  setSalvandoInfo(true);
  const headers = await obterHeadersAuth();
  const resp = await fetch(`/api/pacientes/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(dadosEmergencia),
  });
  if (resp.ok) {
    const atualizado = await resp.json();
    setPaciente((prev) => (prev ? { ...prev, ...atualizado } : prev));
    setEditandoInfo(false);
  }
  setSalvandoInfo(false);
}
```

- [ ] **Passo 5: Adicionar card "Informações adicionais" no JSX**

Após a seção `{/* Dados do paciente */}` e antes da seção `{/* Sessões */}`, adicionar:

```tsx
{/* Informações adicionais */}
<section className="bg-white border border-[#D4C5C0]/60 rounded-lg p-6 mb-6">
  <div className="flex items-center justify-between mb-4">
    <h2 className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/40">
      Informações adicionais
    </h2>
    {!editandoInfo && (
      <button
        onClick={() => setEditandoInfo(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md hover:border-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-all"
      >
        <Pencil size={12} />
        Editar
      </button>
    )}
  </div>

  {editandoInfo ? (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-[#1E2A3A]/40 block mb-1">Nome do contato</label>
          <input
            type="text"
            value={dadosEmergencia.contatoEmergenciaNome}
            onChange={(e) =>
              setDadosEmergencia((p) => ({ ...p, contatoEmergenciaNome: e.target.value }))
            }
            placeholder="Nome completo"
            className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
          />
        </div>
        <div>
          <label className="text-xs text-[#1E2A3A]/40 block mb-1">Telefone de emergência</label>
          <input
            type="tel"
            value={dadosEmergencia.contatoEmergenciaTelefone}
            onChange={(e) =>
              setDadosEmergencia((p) => ({ ...p, contatoEmergenciaTelefone: e.target.value }))
            }
            placeholder="(11) 99999-9999"
            className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
          />
        </div>
        <div>
          <label className="text-xs text-[#1E2A3A]/40 block mb-1">Relação</label>
          <input
            type="text"
            value={dadosEmergencia.contatoEmergenciaRelacao}
            onChange={(e) =>
              setDadosEmergencia((p) => ({ ...p, contatoEmergenciaRelacao: e.target.value }))
            }
            placeholder="Ex: cônjuge, mãe, filho"
            className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
          />
        </div>
        <div>
          <label className="text-xs text-[#1E2A3A]/40 block mb-1">Plano de saúde</label>
          <input
            type="text"
            value={dadosEmergencia.planoSaude}
            onChange={(e) =>
              setDadosEmergencia((p) => ({ ...p, planoSaude: e.target.value }))
            }
            placeholder="Ex: Unimed, Bradesco Saúde"
            className="w-full h-9 px-3 text-sm border border-[#D4C5C0] rounded-md focus:outline-none focus:border-[#C9847A] bg-white"
          />
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <button
          onClick={aoSalvarInfoAdicionais}
          disabled={salvandoInfo}
          className="px-4 py-1.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-xs font-medium transition-all disabled:opacity-50"
        >
          {salvandoInfo ? "Salvando..." : "Salvar"}
        </button>
        <button
          onClick={() => setEditandoInfo(false)}
          className="px-4 py-1.5 border border-[#D4C5C0] text-[#1E2A3A]/60 rounded-md text-xs hover:text-[#1E2A3A] transition-colors"
        >
          Cancelar
        </button>
      </div>
    </div>
  ) : (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <InfoItem
        icone={<Phone size={15} />}
        label="Contato de emergência"
        valor={
          paciente.contatoEmergenciaNome
            ? `${paciente.contatoEmergenciaNome}${
                paciente.contatoEmergenciaRelacao
                  ? ` (${paciente.contatoEmergenciaRelacao})`
                  : ""
              }`
            : "—"
        }
      />
      <InfoItem
        icone={<Phone size={15} />}
        label="Telefone de emergência"
        valor={paciente.contatoEmergenciaTelefone ?? "—"}
      />
      <InfoItem
        icone={<FileText size={15} />}
        label="Plano de saúde"
        valor={paciente.planoSaude ?? "—"}
      />
    </div>
  )}
</section>
```

---

## Task 14: Variável de ambiente CRON_SECRET

**Files:**
- Modify: `.env.example`

- [ ] **Passo 1: Adicionar CRON_SECRET ao .env.example**

Adicionar ao final do arquivo `.env.example`:

```env

# Cron — string aleatória longa para proteger os endpoints de cron
# Configurar no Vercel Cron (header x-cron-secret) ou serviço de agendamento externo
CRON_SECRET=
```

---

## Task 15: Build final e verificação

- [ ] **Passo 1: Executar build**

```bash
npm run build 2>&1
```

Saída esperada: `✓ Compiled successfully` e todas as 31 rotas geradas sem erros TypeScript.

- [ ] **Passo 2: Verificar que os novos endpoints retornam 401 sem credenciais**

```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/lembretes
# Esperado: 401

curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/lembretes-pagamento
# Esperado: 401
```

- [ ] **Passo 3: Commit**

```bash
git add -A
git commit -m "feat: fase 1 batch a — especialidade, recorrência, emergência, lembretes"
```

---

## Checklist de convenções

- [ ] Todos os nomes de variáveis, funções e comentários em português
- [ ] Nenhum uso de `any` — verificar com `grep -r ": any" app/ lib/`
- [ ] Zod em todos os routes que aceitam body
- [ ] Todos os queries Prisma escopados por `profissionalId`
- [ ] Nenhum hard-delete — apenas `arquivado: true` ou flags de status
