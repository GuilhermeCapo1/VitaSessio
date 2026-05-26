const ASAAS_BASE =
  process.env.ASAAS_AMBIENTE === "production"
    ? "https://api.asaas.com/api/v3"
    : "https://sandbox.asaas.com/api/v3";

function cabecalhos() {
  const chave = process.env.ASAAS_API_KEY;
  if (!chave) {
    throw new Error("ASAAS_API_KEY não configurada. Adicione a variável ao .env.local.");
  }
  return {
    "Content-Type": "application/json",
    "access_token": chave,
    "User-Agent": "VitaSessio/1.0",
  };
}

async function verificarErroAsaas(resp: Response): Promise<void> {
  if (!resp.ok) {
    const data = await resp.json().catch(() => ({}));
    const mensagem =
      (data as { errors?: { description: string }[] }).errors?.[0]?.description ??
      `Erro Asaas ${resp.status}`;
    throw new Error(mensagem);
  }
}

export async function criarOuBuscarClienteAsaas(
  nome: string,
  email?: string | null,
  telefone?: string | null
): Promise<string> {
  if (email) {
    const resp = await fetch(
      `${ASAAS_BASE}/customers?email=${encodeURIComponent(email)}&limit=1`,
      { headers: cabecalhos() }
    );
    if (resp.ok) {
      const data = await resp.json() as { data?: { id: string }[] };
      if (data.data && data.data.length > 0) return data.data[0].id;
    }
  }

  const resp = await fetch(`${ASAAS_BASE}/customers`, {
    method: "POST",
    headers: cabecalhos(),
    body: JSON.stringify({
      name: nome,
      ...(email ? { email } : {}),
      ...(telefone
        ? { mobilePhone: telefone.replace(/\D/g, "").slice(0, 11) }
        : {}),
    }),
  });
  await verificarErroAsaas(resp);
  const data = await resp.json() as { id: string };
  return data.id;
}

export async function criarCobrancaPix(
  asaasClienteId: string,
  valor: number,
  descricao: string
): Promise<{
  asaasCobrancaId: string;
  pixQrCode: string;
  pixQrCodeImagem: string;
}> {
  const vencimento = new Date();
  vencimento.setDate(vencimento.getDate() + 7);

  const respPgto = await fetch(`${ASAAS_BASE}/payments`, {
    method: "POST",
    headers: cabecalhos(),
    body: JSON.stringify({
      customer: asaasClienteId,
      billingType: "PIX",
      value: valor,
      dueDate: vencimento.toISOString().slice(0, 10),
      description: descricao,
    }),
  });
  await verificarErroAsaas(respPgto);
  const pagamento = await respPgto.json() as { id: string };

  const respQr = await fetch(
    `${ASAAS_BASE}/payments/${pagamento.id}/pixQrCode`,
    { headers: cabecalhos() }
  );
  await verificarErroAsaas(respQr);
  const qr = await respQr.json() as { payload?: string; encodedImage?: string };

  return {
    asaasCobrancaId: pagamento.id,
    pixQrCode: qr.payload ?? "",
    pixQrCodeImagem: qr.encodedImage ?? "",
  };
}
