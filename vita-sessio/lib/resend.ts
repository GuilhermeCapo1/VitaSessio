import { Resend } from "resend";

export async function enviarEmailExclusaoConta({
  emailProfissional,
  nomeProfissional,
  dataExclusao,
}: {
  emailProfissional: string;
  nomeProfissional: string;
  dataExclusao: Date;
}): Promise<void> {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const dataFormatada = dataExclusao.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><title>Solicitação de exclusão de conta</title></head>
<body style="font-family:'Helvetica Neue',Arial,sans-serif;background:#f7f4f2;margin:0;padding:32px 16px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;border:1px solid #d4c5c0;">
    <div style="background:#1e2a3a;padding:24px 32px;">
      <p style="color:#f7f4f2;font-size:18px;margin:0;font-weight:600;letter-spacing:0.5px;">Vita Sessio</p>
    </div>
    <div style="padding:32px;">
      <h1 style="color:#1e2a3a;font-size:20px;margin:0 0 6px 0;font-weight:600;">Solicitação de exclusão recebida</h1>
      <p style="color:#7a6e6a;font-size:14px;margin:0 0 24px 0;">Olá, ${nomeProfissional}.</p>
      <div style="background:#fff5f5;border-radius:6px;padding:20px;margin-bottom:24px;border-left:3px solid #c0392b;">
        <p style="margin:0;color:#1e2a3a;font-size:13px;line-height:1.6;">
          Recebemos sua solicitação de exclusão de conta. Seus dados serão <strong>permanentemente removidos em ${dataFormatada}</strong>, conforme a LGPD (Lei nº 13.709/2018).
        </p>
      </div>
      <p style="color:#7a6e6a;font-size:13px;line-height:1.6;margin:0;">
        Se você não solicitou essa exclusão ou mudou de ideia, entre em contato com nosso suporte antes dessa data para cancelar o processo.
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
    subject: "Solicitação de exclusão de conta recebida — Vita Sessio",
    html,
  });
}

const resend = new Resend(process.env.RESEND_API_KEY);

export async function enviarEmailConfirmacaoSessao({
  emailPaciente,
  nomePaciente,
  nomePsicologa,
  dataHora,
  duracaoMin,
}: {
  emailPaciente: string;
  nomePaciente: string;
  nomePsicologa: string;
  dataHora: Date;
  duracaoMin: number;
}) {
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
<head><meta charset="UTF-8"><title>Confirmação de Consulta</title></head>
<body style="font-family:'Helvetica Neue',Arial,sans-serif;background:#f7f4f2;margin:0;padding:32px 16px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;border:1px solid #d4c5c0;">
    <div style="background:#1e2a3a;padding:24px 32px;">
      <p style="color:#f7f4f2;font-size:18px;margin:0;font-weight:600;letter-spacing:0.5px;">Vita Sessio</p>
    </div>
    <div style="padding:32px;">
      <h1 style="color:#1e2a3a;font-size:20px;margin:0 0 6px 0;font-weight:600;">Sua consulta está confirmada</h1>
      <p style="color:#7a6e6a;font-size:14px;margin:0 0 24px 0;">Olá, ${nomePaciente}!</p>
      <div style="background:#f7f4f2;border-radius:6px;padding:20px;margin-bottom:24px;">
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Psicóloga:</strong> ${nomePsicologa}</p>
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Data:</strong> ${dataFormatada}</p>
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Horário:</strong> ${horaFormatada}</p>
        <p style="margin:0;color:#1e2a3a;font-size:13px;"><strong>Duração:</strong> ${duracaoMin} minutos</p>
      </div>
      <p style="color:#7a6e6a;font-size:13px;line-height:1.6;margin:0;">
        Caso precise cancelar ou reagendar, entre em contato com sua psicóloga com antecedência.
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
    subject: `Consulta confirmada — ${dataFormatada} às ${horaFormatada}`,
    html,
  });
}

export async function enviarEmailConfirmacaoPagamento({
  emailPsicologa,
  nomePsicologa,
  nomePaciente,
  valor,
  dataHora,
}: {
  emailPsicologa: string;
  nomePsicologa: string;
  nomePaciente: string;
  valor: number;
  dataHora: Date;
}) {
  const dataFormatada = dataHora.toLocaleDateString("pt-BR", {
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
<head><meta charset="UTF-8"><title>Pagamento Confirmado</title></head>
<body style="font-family:'Helvetica Neue',Arial,sans-serif;background:#f7f4f2;margin:0;padding:32px 16px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;border:1px solid #d4c5c0;">
    <div style="background:#1e2a3a;padding:24px 32px;">
      <p style="color:#f7f4f2;font-size:18px;margin:0;font-weight:600;letter-spacing:0.5px;">Vita Sessio</p>
    </div>
    <div style="padding:32px;">
      <h1 style="color:#1e2a3a;font-size:20px;margin:0 0 6px 0;font-weight:600;">Pagamento recebido</h1>
      <p style="color:#7a6e6a;font-size:14px;margin:0 0 24px 0;">Olá, ${nomePsicologa}!</p>
      <div style="background:#f0faf5;border-radius:6px;padding:20px;margin-bottom:24px;border-left:3px solid #2e7d5e;">
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Paciente:</strong> ${nomePaciente}</p>
        <p style="margin:0 0 10px 0;color:#1e2a3a;font-size:13px;"><strong>Sessão:</strong> ${dataFormatada}</p>
        <p style="margin:0;color:#2e7d5e;font-size:16px;font-weight:600;">${valorFormatado}</p>
      </div>
      <p style="color:#7a6e6a;font-size:13px;line-height:1.6;margin:0;">
        O pagamento foi confirmado via PIX e registrado automaticamente no seu financeiro.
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
    to: emailPsicologa,
    subject: `Pagamento recebido — ${nomePaciente} · ${valorFormatado}`,
    html,
  });
}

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
