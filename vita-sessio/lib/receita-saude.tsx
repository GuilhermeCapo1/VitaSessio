import React from "react";
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";

type DadosReceita = {
  nomePaciente: string;
  nomeProfissional: string;
  especialidade: string;
  registroProfissional: string;
  dataHora: Date;
  valor: number;
};

const ESPECIALIDADE_LABEL: Record<string, string> = {
  psicologia: "Psicologia",
  fisioterapia: "Fisioterapia",
  nutricao: "Nutrição",
  fonoaudiologia: "Fonoaudiologia",
  terapia_ocupacional: "Terapia Ocupacional",
  outro: "Serviços de Saúde",
};

const TITULO_PROFISSIONAL: Record<string, string> = {
  psicologia: "Psicólogo(a)",
  fisioterapia: "Fisioterapeuta",
  nutricao: "Nutricionista",
  fonoaudiologia: "Fonoaudiólogo(a)",
  terapia_ocupacional: "Terapeuta Ocupacional",
  outro: "Profissional de Saúde",
};

const estilos = StyleSheet.create({
  pagina: {
    padding: 60,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
    fontSize: 11,
  },
  titulo: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    textAlign: "center",
    marginBottom: 4,
    textTransform: "uppercase",
  },
  subtitulo: {
    fontSize: 9,
    textAlign: "center",
    color: "#666",
    marginBottom: 30,
  },
  divisor: {
    borderBottom: "1 solid #ccc",
    marginVertical: 20,
  },
  campo: {
    marginBottom: 14,
  },
  rotulo: {
    fontSize: 8,
    color: "#666",
    marginBottom: 3,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  valorCampo: {
    fontSize: 11,
  },
  subValor: {
    fontSize: 9,
    color: "#555",
    marginTop: 1,
  },
  totalLabel: {
    fontSize: 9,
    color: "#666",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    textAlign: "right",
    marginBottom: 2,
  },
  totalValor: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
  },
  assinatura: {
    marginTop: 60,
    borderTop: "1 solid #1a1a1a",
    paddingTop: 8,
    alignItems: "center",
  },
  assinaturaTexto: {
    fontSize: 10,
    textAlign: "center",
  },
  assinaturaSubTexto: {
    fontSize: 8,
    color: "#888",
    marginTop: 2,
    textAlign: "center",
  },
});

function DocumentoReceita({ dados }: { dados: DadosReceita }) {
  const dataFormatada = dados.dataHora.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });

  const valorFormatado = dados.valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const especialidadeLabel =
    ESPECIALIDADE_LABEL[dados.especialidade] ?? "Serviços de Saúde";
  const tituloProfissional =
    TITULO_PROFISSIONAL[dados.especialidade] ?? "Profissional de Saúde";

  return (
    <Document>
      <Page size="A4" style={estilos.pagina}>
        <Text style={estilos.titulo}>Recibo de Prestação de Serviços de Saúde</Text>
        <Text style={estilos.subtitulo}>
          Válido para dedução no Imposto de Renda — Art. 8º, II, "a" da Lei 9.250/95
        </Text>

        <View style={estilos.divisor} />

        <View style={estilos.campo}>
          <Text style={estilos.rotulo}>Prestador de Serviços</Text>
          <Text style={estilos.valorCampo}>{dados.nomeProfissional}</Text>
          <Text style={estilos.subValor}>
            {tituloProfissional} · {dados.registroProfissional}
          </Text>
        </View>

        <View style={estilos.campo}>
          <Text style={estilos.rotulo}>Beneficiário</Text>
          <Text style={estilos.valorCampo}>{dados.nomePaciente}</Text>
        </View>

        <View style={estilos.campo}>
          <Text style={estilos.rotulo}>Descrição do Serviço</Text>
          <Text style={estilos.valorCampo}>Sessão de {especialidadeLabel}</Text>
        </View>

        <View style={estilos.campo}>
          <Text style={estilos.rotulo}>Data da Sessão</Text>
          <Text style={estilos.valorCampo}>{dataFormatada}</Text>
        </View>

        <View style={estilos.divisor} />

        <Text style={estilos.totalLabel}>Total recebido</Text>
        <Text style={estilos.totalValor}>{valorFormatado}</Text>

        <View style={estilos.assinatura}>
          <Text style={estilos.assinaturaTexto}>{dados.nomeProfissional}</Text>
          <Text style={estilos.assinaturaSubTexto}>
            {tituloProfissional} · {dados.registroProfissional}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

export async function gerarReceitaSaudePDF(dados: DadosReceita): Promise<Buffer> {
  const resultado = await renderToBuffer(<DocumentoReceita dados={dados} />);
  return Buffer.from(resultado);
}
