# Vita Sessio — Contexto do Projeto

## O que é

SaaS para psicólogas autônomas brasileiras gerenciarem pacientes, sessões,
prontuários e cobranças — com IA para transcrever e resumir sessões automaticamente.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend + Backend | Next.js 15 com App Router e TypeScript |
| UI | Shadcn/UI + Tailwind CSS |
| ORM | Prisma |
| Banco de dados | Supabase (PostgreSQL + Auth + Storage) |
| Email | Resend |
| Pagamentos | Asaas (PIX) |
| Transcrição | OpenAI Whisper (`whisper-1`) |
| Resumo IA | OpenAI GPT-4o mini |

---

## Regras de código (seguir sempre, sem exceção)

- Comentários sempre em português
- Nomes de variáveis, funções, arquivos e pastas em português
- Componentes organizados em arquivos separados por responsabilidade
- TypeScript tipado em tudo — nunca usar `any`
- Tratamento de erro em todas as rotas de API com mensagens em português
- Validação de formulários com Zod
- RLS ativo no Supabase — cada psicóloga só acessa seus próprios dados
- Nunca deletar registros do banco — usar campo `arquivado: true` para inativar

---

## Estrutura de pastas

```
vita-sessio/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── cadastro/page.tsx
│   │   └── esqueci-senha/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── onboarding/page.tsx
│   │   ├── agenda/
│   │   │   └── page.tsx
│   │   ├── pacientes/
│   │   │   ├── page.tsx
│   │   │   ├── novo/page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── prontuarios/
│   │   │   └── [sessao_id]/page.tsx
│   │   ├── financeiro/
│   │   │   └── page.tsx
│   │   └── configuracoes/
│   │       └── page.tsx
│   ├── api/
│   │   ├── pacientes/
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   ├── sessoes/
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   ├── prontuarios/
│   │   │   ├── route.ts
│   │   │   └── [id]/route.ts
│   │   ├── transcrever/route.ts
│   │   ├── resumir/route.ts
│   │   ├── cobrancas/route.ts
│   │   └── webhook/
│   │       └── asaas/route.ts
│   └── components/
│       ├── ui/
│       ├── layout/
│       │   ├── Sidebar.tsx
│       │   └── Header.tsx
│       ├── agenda/
│       │   ├── CalendarioSemanal.tsx
│       │   ├── ModalAgendamento.tsx
│       │   └── CardSessao.tsx
│       ├── pacientes/
│       │   ├── ListaPacientes.tsx
│       │   └── FormularioPaciente.tsx
│       ├── prontuario/
│       │   ├── FormularioDAP.tsx
│       │   └── HistoricoProntuarios.tsx
│       ├── ia/
│       │   ├── Gravador.tsx
│       │   └── BotaoGerarIA.tsx
│       └── financeiro/
│           ├── ResumoMensal.tsx
│           └── TabelaCobrancas.tsx
├── lib/
│   ├── prisma.ts
│   ├── supabase.ts
│   ├── openai.ts
│   ├── asaas.ts
│   ├── resend.ts
│   └── utils.ts
├── hooks/
│   ├── use-pacientes.ts
│   ├── use-sessoes.ts
│   └── use-prontuarios.ts
├── types/
│   ├── paciente.ts
│   ├── sessao.ts
│   └── prontuario.ts
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── public/
│   └── logo.svg
├── middleware.ts
├── .env.local
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

---

## Schema do banco (Prisma + PostgreSQL)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Profissional {
  id                  String    @id @default(uuid())
  email               String    @unique
  nome                String
  crp                 String
  telefone            String?
  avatarUrl           String?
  valorSessaoPadrao   Decimal   @default(0) @db.Decimal(10, 2)
  duracaoPadraoMin    Int       @default(50)
  horariosDisponiveis Json?
  onboardingFeito     Boolean   @default(false)
  criadoEm            DateTime  @default(now())
  atualizadoEm        DateTime  @updatedAt

  pacientes   Paciente[]
  sessoes     Sessao[]
  prontuarios Prontuario[]
  cobrancas   Cobranca[]

  @@index([email])
}

model Paciente {
  id              String    @id @default(uuid())
  profissionalId  String
  profissional    Profissional @relation(fields: [profissionalId], references: [id])
  nome            String
  telefone        String?
  email           String?
  dataNascimento  DateTime?
  observacoes     String?
  arquivado       Boolean   @default(false)
  criadoEm        DateTime  @default(now())
  atualizadoEm    DateTime  @updatedAt

  sessoes     Sessao[]
  prontuarios Prontuario[]
  cobrancas   Cobranca[]

  @@index([profissionalId])
  @@index([nome])
}

model Sessao {
  id             String   @id @default(uuid())
  profissionalId String
  profissional   Profissional @relation(fields: [profissionalId], references: [id])
  pacienteId     String
  paciente       Paciente @relation(fields: [pacienteId], references: [id])
  dataHora       DateTime
  duracaoMin     Int      @default(50)
  valor          Decimal  @db.Decimal(10, 2)
  status         String   @default("agendada") // agendada | realizada | cancelada | falta
  audioUrl       String?
  criadoEm       DateTime @default(now())
  atualizadoEm   DateTime @updatedAt

  prontuario Prontuario?
  cobranca   Cobranca?

  @@index([profissionalId])
  @@index([pacienteId])
  @@index([dataHora])
  @@index([status])
}

model Prontuario {
  id             String   @id @default(uuid())
  sessaoId       String   @unique
  sessao         Sessao   @relation(fields: [sessaoId], references: [id])
  profissionalId String
  profissional   Profissional @relation(fields: [profissionalId], references: [id])
  pacienteId     String
  paciente       Paciente @relation(fields: [pacienteId], references: [id])
  dados          String?
  avaliacao      String?
  plano          String?
  transcricao    String?
  geradoPorIA    Boolean  @default(false)
  criadoEm       DateTime @default(now())
  atualizadoEm   DateTime @updatedAt

  @@index([profissionalId])
  @@index([pacienteId])
}

model Cobranca {
  id                   String    @id @default(uuid())
  profissionalId       String
  profissional         Profissional @relation(fields: [profissionalId], references: [id])
  pacienteId           String
  paciente             Paciente  @relation(fields: [pacienteId], references: [id])
  sessaoId             String?   @unique
  sessao               Sessao?   @relation(fields: [sessaoId], references: [id])
  valor                Decimal   @db.Decimal(10, 2)
  status               String    @default("pendente") // pendente | pago | cancelado
  metodoPagamento      String?   // pix | dinheiro | cartao | transferencia
  asaasCobrancaId      String?
  asaasPixQrCode       String?
  asaasPixQrCodeImagem String?
  paidAt               DateTime?
  criadoEm             DateTime  @default(now())
  atualizadoEm         DateTime  @updatedAt

  @@index([profissionalId])
  @@index([status])
}
```

---

## Variáveis de ambiente (.env.local)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# OpenAI
OPENAI_API_KEY=

# Asaas
ASAAS_API_KEY=
ASAAS_WEBHOOK_SECRET=
ASAAS_AMBIENTE=sandbox   # trocar para production quando for ao ar

# Resend
RESEND_API_KEY=
RESEND_EMAIL_REMETENTE=noreply@vitasessio.com.br

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Fluxo principal do produto

```
Psicóloga cadastra conta
        ↓
Onboarding (valor/sessão, duração, horários)
        ↓
Cadastra paciente
        ↓
Agenda sessão → paciente recebe email de confirmação
        ↓
Realiza sessão → grava áudio no app
        ↓
Clica "Gerar com IA" → Whisper transcreve → GPT-4o mini preenche DAP
        ↓
Psicóloga revisa e salva prontuário
        ↓
Gera cobrança PIX via Asaas → paciente paga
        ↓
Sistema confirma pagamento automaticamente via webhook
```

---

## Regras de negócio importantes

- Uma sessão tem no máximo um prontuário
- Uma sessão tem no máximo uma cobrança
- Pacientes arquivados não aparecem nas listagens mas os dados são mantidos
- Prontuários nunca são deletados — apenas editados
- O campo `geradoPorIA` marca se o DAP foi gerado automaticamente (para auditoria)
- Status de sessão: `agendada` → `realizada` ou `cancelada` ou `falta`
- Status de cobrança: `pendente` → `pago` ou `cancelado`

---

## Como entregar cada feature

Ao implementar qualquer funcionalidade, sempre entregar:

1. Todos os arquivos necessários completos e funcionando
2. Comandos de instalação se precisar de nova dependência (`npm install ...`)
3. Qualquer variável de ambiente nova com instrução de onde obter
4. Se alterar o schema Prisma, incluir o comando de migration:
   `npx prisma migrate dev --name nome-da-migration`

---

## O que NÃO existe neste projeto (não implementar)

- Odontograma ou qualquer feature de dentista
- Testes psicológicos (PHQ-9, GAD-7) — fase futura
- WhatsApp / Z-API — fase futura
- Dashboard com gráficos de BI — fase futura
- Multi-tenancy por profissão — é só para psicólogas
- Temas roxo/azul por profissão — um tema só
- Landing pages separadas por profissão
- Sistema de planos/assinatura — fase futura

---

## Instrução para início de cada sessão

Antes de começar qualquer tarefa:
1. Leia este arquivo CONTEXT.md por completo
2. Verifique os arquivos já existentes no projeto para não sobrescrever nada
3. Siga rigorosamente as regras de código definidas acima
4. Em caso de dúvida entre duas abordagens, escolha a mais simples
