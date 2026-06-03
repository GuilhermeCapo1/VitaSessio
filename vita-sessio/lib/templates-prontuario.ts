const segurancaClinica = `
⚠️ PRIORIDADE ABSOLUTA: Se o paciente mencionar ideação suicida, autolesão, violência,
abuso ou risco iminente, registrar EM DESTAQUE no início do prontuário com:
- Nível de risco (baixo/médio/alto/crítico)
- Plano de ação imediato
- Recursos de suporte mobilizados
Isso TEM PRIORIDADE sobre qualquer abordagem teórica.
`.trim();

const lgpdSigilo = `
🔒 LGPD E SIGILO: Nunca incluir nomes completos de terceiros, endereços exatos,
números de documentos ou dados identificáveis diretos. Usar iniciais ou descrições
genéricas (ex: "mãe do paciente", "esposa M.", "colega de trabalho").
`.trim();

const basePrompt = `${segurancaClinica}\n\n${lgpdSigilo}\n\n`;

export function selecionarPromptAbordagem(abordagem: string | null): string {
  if (!abordagem) return "";

  switch (abordagem) {
    case "psicanalise":
      return `${basePrompt}FOCO DA ABORDAGEM PSICANALÍTICA:

Conteúdo inconsciente, mecanismos de defesa (negação, projeção, racionalização, recalque, formação reativa)
Transferência e contratransferência — registrar reações do terapeuta se clinicamente relevante
Associações livres, sonhos, atos falhos, lapsos de memória
Vocabulário obrigatório: eu, id, supereu, pulsão, rebatimento, complexo, fantasia inconsciente
Estrutura DAP: destacar conteúdo MANIFESTO (o que foi dito) vs. LATENTE (o que pode significar)
NÃO usar diagnósticos categóricos — psicanálise trabalha com singularidade do sujeito
Se mencionar infância, figuras parentais ou traumas: explorar significado simbólico e repetições
Adaptação por faixa etária: criança → brincar, desenho, narrativas; adolescente → identidade, sexualidade, ideais; adulto → relações objetais, sintoma; idoso → elaboração, luto, legado`;

    case "tcc":
      return `${basePrompt}FOCO DA ABORDAGEM COGNITIVO-COMPORTAMENTAL (TCC):

Distorções cognitivas: catastrofização, pensamento tudo-ou-nada, generalização excessiva, leitura mental, personalização, filtro mental, desqualificação do positivo
Crenças centrais e crenças intermediárias desadaptativas
Padrões comportamentais disfuncionais e esquemas de evitação
Tarefas de casa discutidas ou combinadas — registrar se foram realizadas
Linguagem estruturada e objetiva; DAP deve incluir registros de pensamento e habilidades aprendidas
Objetivos terapêuticos MENSURÁVEIS se discutidos (ex: "reduzir episódios de ansiedade de 5x para 2x por semana")
Terminologia: reestruturação cognitiva, dessensibilização, exposição, reforço, extinção, modelagem
Adaptação por faixa etária: criança → reforço positivo, fichas de comportamento, participação dos pais; adolescente → autonomia, psicoeducação, habilidades sociais; adulto → reestruturação cognitiva clássica; idoso → adaptação ao luto, funcionalidade`;

    case "humanista":
      return `${basePrompt}FOCO DA ABORDAGEM HUMANISTA / CENTRADA NA PESSOA:

Relação terapêutica como fator central de mudança — registrar qualidade do vínculo
Empatia, aceitação incondicional e congruência do terapeuta
Autopercepção do paciente, autoconceito e autoimagem
Potencial de crescimento e autoatualização
EVITAR diagnósticos e rótulos — centrar narrativa na experiência subjetiva do paciente
Registrar momentos de insight, mudança de perspectiva ou ampliação de consciência
Terminologia: congruência, self, tendência atualizante, experiência organísmica, campo fenomenológico
Adaptação por faixa etária: criança → expressão livre, validação emocional; adolescente → identidade, autonomia; adulto → sentido de vida, autorrealização; idoso → integridade do ego, aceitação`;

    case "gestalt":
      return `${basePrompt}FOCO DA ABORDAGEM GESTALT:

Experiência do AQUI E AGORA — o que está acontecendo neste momento na sessão
Gestalts incompletas — situações do passado não resolvidas que interferem no presente
Ciclo de contato e retirada — onde há interrupção (confluência, retroflexão, projeção, deflexão, introjeção, egotismo)
Consciência corporal e expressão somática se mencionada
Responsabilidade pessoal e consciência de escolhas
Linguagem no PRESENTE: "percebo que", "sinto que", "neste momento"
Experimentos gestálticos realizados — registrar técnica usada e resposta do paciente
Adaptação por faixa etária: criança → jogo simbólico, dramatização, expressão corporal; adolescente → identidade, autonomia, conflito familiar; adulto → aqui-e-agora clássico, experimentos; idoso → integração de vida, luto, sentido`;

    case "sistemica":
      return `${basePrompt}FOCO DA ABORDAGEM SISTÊMICA:

Padrões relacionais e dinâmicas familiares — o problema não está no indivíduo, mas no sistema
Causalidade circular — como cada membro influencia e é influenciado pelos outros
Papéis dentro do sistema (bode expiatório, cuidador, mediador, etc.)
Triangulações, alianças e coalizões familiares
Genograma — atualizar se novas informações surgirem
Outros significativos sempre que mencionados — registrar padrão relacional
Terminologia: homeostase, diferenciação, limite, subsistema, entrevista circular
Adaptação: registrar qual sistema está em foco (conjugal, parental, fraternal, trabalho, amizades)`;

    case "transpessoal":
      return `${basePrompt}FOCO DA ABORDAGEM TRANSPESSOAL:

Dimensão espiritual e transcendental se mencionada pelo paciente — sempre respeitar o referencial do paciente
Experiências de expansão de consciência, estados não ordinários, práticas contemplativas
Sentido de vida, propósito, conexão com algo maior
Integração de experiências de crise espiritual ou emergência transpessoal
Não impor nem invalidar crenças religiosas ou espirituais — postura de respeito radical
Terminologia: self transpessoal, experiências de pico, estados alterados, espiritualidade, consciência expandida
Registrar se práticas (meditação, oração, rituais) foram discutidas e seu papel terapêutico
Adaptação por faixa etária: adolescente → identidade espiritual em formação; adulto → crise de sentido, propósito; idoso → preparação para morte, legado espiritual`;

    case "integrativa":
      return `${basePrompt}FOCO DA ABORDAGEM INTEGRATIVA / ECLÉTICA:

Linguagem neutra e flexível — não privilegiar nenhuma escola teórica específica
Adaptar o foco conforme o que emergir na sessão: conteúdo emocional, cognitivo, relacional ou somático
Registrar qual lens teórico foi predominante nesta sessão (ex: "nesta sessão predominou foco cognitivo")
Objetivos terapêuticos claros independente da técnica usada
Atenção à relação terapêutica como fator comum de todas as abordagens
Registrar técnicas específicas utilizadas se relevante`;

    default:
      return "";
  }
}

export function labelAbordagem(abordagem: string): string {
  const labels: Record<string, string> = {
    psicanalise:  "Psicanálise / Psicodinâmica",
    tcc:          "Cognitivo-Comportamental (TCC)",
    humanista:    "Humanista / Centrada na Pessoa",
    gestalt:      "Gestalt",
    sistemica:    "Sistêmica",
    transpessoal: "Transpessoal",
    integrativa:  "Integrativa / Eclética",
  };
  return labels[abordagem] ?? abordagem;
}

export function selecionarTemplatePrompt(especialidade: string, modelo: "DAP" | "BIRP" | "SOAP" | "livre"): string {
  const contextos: Record<string, string> = {
    psicologia:          "Você é um psicólogo clínico brasileiro especializado em documentação clínica.",
    fisioterapia:        "Você é um fisioterapeuta clínico brasileiro especializado em documentação clínica.",
    nutricao:            "Você é um nutricionista clínico brasileiro especializado em documentação clínica.",
    fonoaudiologia:      "Você é um fonoaudiólogo clínico brasileiro especializado em documentação clínica.",
    terapia_ocupacional: "Você é um terapeuta ocupacional brasileiro especializado em documentação clínica.",
    outro:               "Você é um profissional de saúde brasileiro especializado em documentação clínica.",
  };
  const contexto = contextos[especialidade] ?? contextos.outro;

  const instrucoes: Record<string, string> = {
    DAP: `Analise a transcrição e preencha o prontuário no formato DAP.
Responda SOMENTE em JSON válido com estas três chaves:
- "dados": relato subjetivo — o que o paciente trouxe, relatou e sentiu durante a sessão
- "avaliacao": interpretação clínica — padrões observados, hipóteses, evolução terapêutica
- "plano": próximos passos — tarefas, temas para próxima sessão, encaminhamentos`,

    BIRP: `Analise a transcrição e preencha o prontuário no formato BIRP.
Responda SOMENTE em JSON válido com estas quatro chaves:
- "comportamento": comportamento e conteúdo trazido pelo paciente — como se apresentou, o que relatou
- "intervencao": intervenções realizadas pelo profissional — técnicas, perguntas, condutas aplicadas
- "resposta": como o paciente reagiu às intervenções — reações, insights, resistências
- "plano": próximos passos — encaminhamentos, tarefas, metas para a próxima sessão`,

    SOAP: `Analise a transcrição e preencha o prontuário no formato SOAP.
Responda SOMENTE em JSON válido com estas quatro chaves:
- "subjetivo": o que o paciente relatou — queixas, sintomas, percepções subjetivas
- "objetivo": o que o profissional observou — comportamento, afeto, dados objetivos da sessão
- "avaliacao": análise clínica integrada — hipóteses, diagnóstico funcional, evolução
- "plano": conduta — intervenções, orientações, encaminhamentos, próxima sessão`,

    livre: `Analise a transcrição e escreva uma evolução clínica em formato narrativo livre.
Responda SOMENTE em JSON válido com esta chave:
- "evolucaoLivre": narrativa clínica completa da sessão — contexto, conteúdo trabalhado, observações clínicas, hipóteses e próximos passos. Escreva em prosa corrida, sem subtítulos ou marcadores.`,
  };
  const instrucao = instrucoes[modelo] ?? instrucoes.DAP;

  const rodape = `Use linguagem técnica e profissional em português brasileiro.
Mantenha confidencialidade: não repita nomes reais que apareçam na transcrição.
Seja objetivo e conciso.`;

  return `${contexto}\n\n${instrucao}\n\n${rodape}`;
}

export function selecionarRotulosCampos(especialidade: string): {
  dados: string;
  avaliacao: string;
  plano: string;
} {
  switch (especialidade) {
    case "fisioterapia":
      return { dados: "Subjetivo", avaliacao: "Objetivo + Avaliação", plano: "Plano" };
    case "nutricao":
      return { dados: "Avaliação Nutricional", avaliacao: "Conduta", plano: "Metas" };
    case "fonoaudiologia":
      return { dados: "Observações Clínicas", avaliacao: "Avaliação", plano: "Conduta" };
    case "terapia_ocupacional":
      return { dados: "Observações", avaliacao: "Avaliação Funcional", plano: "Plano Terapêutico" };
    case "outro":
      return { dados: "Observações", avaliacao: "Avaliação", plano: "Conduta" };
    case "psicologia":
    default:
      return { dados: "Dados", avaliacao: "Avaliação", plano: "Plano" };
  }
}
