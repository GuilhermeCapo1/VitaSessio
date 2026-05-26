# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Project Is

VitaSessio is a SaaS platform for independent Brazilian psychologists to manage patients, sessions, medical records (prontuários), and billing — with AI-powered audio transcription and DAP-format session summarization.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend + Backend | Next.js 15 App Router + TypeScript |
| UI | Shadcn/UI + Tailwind CSS |
| ORM | Prisma |
| Database | Supabase (PostgreSQL + Auth + Storage) |
| Email | Resend |
| Payments | Asaas (PIX) |
| Transcription | OpenAI Whisper (`whisper-1`) |
| AI Summary | OpenAI GPT-4o mini |

## Commands

```bash
npm install                                          # install dependencies
npm run dev                                          # start dev server
npm run build                                        # production build
npm run lint                                         # lint
npx prisma migrate dev --name <nome-da-migration>    # run migration after schema changes
npx prisma generate                                  # regenerate Prisma client
npx prisma studio                                    # open DB GUI
```

## Code Rules (mandatory, no exceptions)

- All comments, variable names, function names, file names, and folder names **in Portuguese**
- Full TypeScript — never use `any`
- Form validation with Zod everywhere
- All API routes must have error handling with Portuguese error messages
- Never hard-delete database records — use `arquivado: true` to deactivate
- RLS must be active in Supabase — each psychologist only accesses their own data

## Architecture

### Data Flow

```
Psicóloga cadastra → Onboarding → Cadastra paciente → Agenda sessão
  → Realiza sessão → Grava áudio → "Gerar com IA"
  → Whisper transcreve → GPT-4o mini preenche DAP
  → Psicóloga revisa/salva prontuário
  → Gera cobrança PIX via Asaas → webhook confirma pagamento
```

### Key Modules

- `lib/prisma.ts` — singleton Prisma client
- `lib/supabase.ts` — Supabase client (auth + storage)
- `lib/openai.ts` — Whisper transcription + GPT-4o mini summarization
- `lib/asaas.ts` — PIX charge creation and management
- `lib/resend.ts` — session confirmation emails
- `middleware.ts` — auth protection for dashboard routes
- `app/api/transcrever/route.ts` — receives audio, calls Whisper
- `app/api/resumir/route.ts` — calls GPT-4o mini to fill DAP fields
- `app/api/webhook/asaas/route.ts` — confirms payments from Asaas

### Database Models & Business Rules

- **Profissional** — central entity; owns all other records
- **Paciente** — soft-delete via `arquivado: true`; archived patients stay in history
- **Sessao** — statuses: `agendada` → `realizada` | `cancelada` | `falta`
- **Prontuario** — 1:1 with Sessao; `geradoPorIA` tracks if DAP was AI-generated; never deleted
- **Cobranca** — 1:1 with Sessao; statuses: `pendente` → `pago` | `cancelado`; stores Asaas PIX QR code

### Auth & Security

- Supabase Auth handles authentication; `profissionalId` links Supabase user to `Profissional` record
- All queries must be scoped to the authenticated `profissionalId` (RLS enforces this at DB level)
- `SUPABASE_SERVICE_ROLE_KEY` is only for server-side API routes — never expose to client

## Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# OpenAI
OPENAI_API_KEY=

# Asaas (PIX payments)
ASAAS_API_KEY=
ASAAS_WEBHOOK_SECRET=
ASAAS_AMBIENTE=sandbox   # change to "production" for launch

# Resend (email)
RESEND_API_KEY=
RESEND_EMAIL_REMETENTE=noreply@vitasessio.com.br

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Delivering Features

Every feature delivery must include:
1. All necessary files, complete and functional
2. `npm install <package>` if a new dependency is needed
3. New env vars with instructions on where to get them
4. If Prisma schema changed: `npx prisma migrate dev --name <nome>`

## Out of Scope — Do Not Implement

- Odontogram or dental features
- Psychological tests (PHQ-9, GAD-7) — future phase
- WhatsApp / Z-API — future phase
- BI dashboards — future phase
- Multi-tenancy by profession — this is for psychologists only
- Multiple themes — single theme only
- Subscription/plan system — future phase
