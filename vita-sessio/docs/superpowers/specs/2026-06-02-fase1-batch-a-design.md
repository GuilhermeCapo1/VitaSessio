# Fase 1 — Batch A: Design Spec

**Data:** 2026-06-02
**Projeto:** VitaSessio
**Escopo:** Items 1, 2, 4, 7, 8 da Fase 1

---

## Visão Geral

Batch A implementa a fundação de dados e lógica de backend para cinco novas capacidades:
multi-especialidade, sessões recorrentes, contato de emergência do paciente, lembrete de
consulta por e-mail (cron), e lembrete de cobrança em atraso (cron).

Nenhuma nova página é criada — as mudanças de UI são cirúrgicas (onboarding, modal de
agendamento, seção na página do paciente).

---

## 1. Banco de dados — 4 migrations em sequência

### Migration 1: `add_especialidade_profissional`
Modelo `Profissional` ganha:
```prisma
especialidade        String   @default("psicologia")
registroProfissional String?
```
O campo `crp` permanece intacto para compatibilidade retroativa.

Valores válidos de `especialidade`: `psicologia`, `fisioterapia`, `nutricao`,
`fonoaudiologia`, `terapia_ocupacional`, `outro`.

### Migration 2: `add_recorrencia_lembrete_sessao`
Modelo `Sessao` ganha:
```prisma
recorrencia        String?   // null | "semanal" | "quinzenal" | "mensal"
recorrenciaGrupoId String?   // agrupa sessões recorrentes
lembretEnviado     Boolean   @default(false)
```

### Migration 3: `add_contato_emergencia_paciente`
Modelo `Paciente` ganha:
```prisma
contatoEmergenciaNome     String?
contatoEmergenciaTelefone String?
contatoEmergenciaRelacao  String?
planoSaude                String?
```

### Migration 4: `add_lembrete_pagamento`
Modelo `Cobranca` ganha:
```prisma
lembretePagamentoEnviadoEm DateTime?
```

---

## 2. API

### `PATCH /api/profissionais/eu`
Zod ganha campos opcionais:
- `especialidade`: enum dos 6 valores válidos
- `registroProfissional`: string opcional

GET expõe ambos os campos no select.

### `POST /api/sessoes`
Zod ganha campos opcionais:
- `recorrencia`: enum `semanal | quinzenal | mensal`
- `quantidadeSemanas`: int entre 1 e 52

**Comportamento com recorrência:**
1. Gerar `recorrenciaGrupoId` via `crypto.randomUUID()`
2. Calcular datas:
   - `semanal`: +7 dias por iteração
   - `quinzenal`: +14 dias por iteração
   - `mensal`: mesmo dia do mês, próximo mês (`setMonth(+1)`)
3. Para cada data: executar verificação de conflito (mesma lógica atual)
4. Datas com conflito: adicionar a `datasIgnoradas`, não criar
5. Datas limpas: criar todas em `prisma.$transaction`
6. Retorno quando recorrência ativa: `{ sessoes: Sessao[], datasIgnoradas: string[] }`
7. Retorno sem recorrência: objeto único `Sessao` (compatibilidade retroativa)

### `GET /api/pacientes` e `POST /api/pacientes`
Expõem os 4 novos campos de Paciente no select e validação Zod.

### `GET /api/pacientes/[id]` e `PATCH /api/pacientes/[id]`
Zod ganha os 4 novos campos opcionais.

### `GET /api/lembretes` (novo)
- Proteção: header `x-cron-secret` verificado contra `process.env.CRON_SECRET`
- Query: `status = "agendada"` AND `lembretEnviado = false` AND
  `dataHora BETWEEN now+23h AND now+25h` AND `paciente.email != null`
- Para cada: enviar `enviarLembreteConsulta`, depois `update({ lembretEnviado: true })`
- Retorno: `{ enviados: number, ignorados: number }`

### `GET /api/lembretes-pagamento` (novo)
- Proteção: header `x-cron-secret` verificado contra `process.env.CRON_SECRET`
- Query: `status = "pendente"` AND `lembretePagamentoEnviadoEm = null` AND
  `criadoEm < now - 3 dias`
- Para cada: enviar `enviarLembretePagamento` para `cobranca.profissional.email`,
  depois `update({ lembretePagamentoEnviadoEm: new Date() })`
- Retorno: `{ enviados: number }`

---

## 3. E-mail — 2 novas funções em `lib/resend.ts`

### `enviarLembreteConsulta`
- Destinatário: `paciente.email`
- Conteúdo: nome do paciente, nome do profissional, data/hora, duração
- Assunto: "Lembrete de consulta — amanhã às HH:MM"

### `enviarLembretePagamento`
- Destinatário: `profissional.email`
- Conteúdo: nome do paciente, data da sessão, valor em atraso
- Assunto: "Cobrança em atraso — {nomePaciente}"

---

## 4. UI — 3 alterações cirúrgicas

### Página de onboarding
- Adicionar `<select>` de especialidade antes do campo de registro
- Mudança de label do campo de registro conforme especialidade selecionada:
  - `psicologia` → "CRP"
  - `fisioterapia` → "CREFITO"
  - `nutricao` → "CRN"
  - `fonoaudiologia` → "CRFa"
  - `terapia_ocupacional` → "CREFTO"
  - `outro` → "Registro"
- PATCH envia `especialidade` + `registroProfissional`

### `ModalAgendamento`
- Toggle "Repetir" após campos de data/hora
- Quando ativo: `<select>` (semanal/quinzenal/mensal) + input numérico (1–52)
- Label do input: "semanas" para semanal/quinzenal, "meses" para mensal
- POST envia `recorrencia` + `quantidadeSemanas`
- Se `datasIgnoradas.length > 0`: toast listando as datas ignoradas

### Página do paciente `pacientes/[id]`
- Novo card "Informações adicionais" abaixo das infos do paciente
- Exibe: nome/telefone/relação do contato de emergência e plano de saúde
- Botão "Editar" transforma o card em formulário inline
- Salva via `PATCH /api/pacientes/[id]`

---

## 5. Variáveis de ambiente

```env
# Segredo para endpoints de cron — string aleatória longa
# Configurar no Vercel Cron ou serviço de agendamento externo
CRON_SECRET=
```

Adicionado a `.env.example`.

---

## 6. Ordem de execução

1. Migrations (1→2→3→4) + `npx prisma generate`
2. API: profissionais/eu → sessoes → pacientes → lembretes → lembretes-pagamento
3. Emails: as duas novas funções
4. UI: onboarding → ModalAgendamento → página do paciente
5. `.env.example`
6. `npm run build`

---

## Decisões de design

- **Conflito em recorrência (opção B):** sessões conflitantes são puladas silenciosamente;
  datas ignoradas retornam no payload para exibição no toast.
- **Deduplicação de lembrete de pagamento (opção B):** campo `lembretePagamentoEnviadoEm`
  garante que cada cobrança recebe no máximo um lembrete.
- **`crp` mantido:** campo existente não alterado; `registroProfissional` é campo
  paralelo opcional para outras especialidades.
- **Retorno retrocompatível em POST /api/sessoes:** sem `recorrencia` → objeto único
  (nenhum cliente existente quebra).
