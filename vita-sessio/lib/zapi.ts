// TODO: Z-API é uma API não oficial do WhatsApp. Antes de escalar, migrar para
// Twilio ou API Oficial do WhatsApp Business para evitar bloqueios de conta.

function normalizarTelefone(telefone: string): string {
  const soDigitos = telefone.replace(/\D/g, "");
  if (soDigitos.startsWith("55") && soDigitos.length >= 12) return soDigitos;
  return `55${soDigitos}`;
}

export async function enviarMensagemWhatsApp(
  telefone: string,
  mensagem: string
): Promise<boolean> {
  const instanceId = process.env.ZAPI_INSTANCE_ID;
  const token = process.env.ZAPI_TOKEN;
  const clientToken = process.env.ZAPI_CLIENT_TOKEN;

  if (!instanceId || !token || !clientToken) {
    console.error("[ZAPI] Variáveis de ambiente não configuradas");
    return false;
  }

  try {
    const url = `https://api.z-api.io/instances/${instanceId}/token/${token}/send-text`;
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Client-Token": clientToken,
      },
      body: JSON.stringify({
        phone: normalizarTelefone(telefone),
        message: mensagem,
      }),
    });

    if (!resp.ok) {
      const corpo = await resp.text();
      console.error(`[ZAPI] Falha ao enviar mensagem: ${resp.status} — ${corpo}`);
      return false;
    }

    return true;
  } catch (erro) {
    console.error("[ZAPI]", erro);
    return false;
  }
}
