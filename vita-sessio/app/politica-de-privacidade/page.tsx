import Link from "next/link";

export const metadata = {
  title: "Política de Privacidade — Vita Sessio",
};

export default function PaginaPoliticaPrivacidade() {
  return (
    <div className="min-h-screen bg-white px-6 py-12">
      <div className="max-w-[720px] mx-auto">
        <div className="mb-10">
          <Link
            href="/login"
            className="text-sm text-[#C9847A] hover:underline underline-offset-4"
          >
            ← Voltar para a plataforma
          </Link>
        </div>

        <h1 className="text-3xl font-bold text-[#1E2A3A] mb-2">
          Política de Privacidade
        </h1>
        <p className="text-sm text-[#1E2A3A]/50 mb-10">
          Última atualização: 27 de maio de 2026
        </p>

        <div className="prose prose-sm max-w-none text-[#1E2A3A]/80 space-y-8">

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">1. Quem somos</h2>
            <p>
              O Vita Sessio é uma plataforma de gestão clínica para psicólogas, desenvolvida
              e operada por <strong>[NOME DO OPERADOR]</strong>, com endereço em <strong>[ENDEREÇO]</strong>.
            </p>
            <p className="mt-3">
              Para fins da Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD),
              atuamos como:
            </p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>
                <strong>Controlador</strong> dos dados pessoais das psicólogas usuárias da plataforma
              </li>
              <li>
                <strong>Operador</strong> dos dados pessoais dos pacientes das psicólogas, processados por
                conta e ordem das psicólogas
              </li>
            </ul>
            <p className="mt-3">
              Encarregado de Dados (DPO): <strong>[NOME]</strong> — <strong>[EMAIL]</strong>
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">2. Quais dados coletamos</h2>

            <h3 className="font-medium text-[#1E2A3A] mb-2">
              2.1 Dados das psicólogas (usuárias da plataforma)
            </h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Nome completo, e-mail e senha</li>
              <li>Número de registro profissional (CRP)</li>
              <li>Telefone e endereço (opcional)</li>
              <li>Dados de uso da plataforma (logs de acesso, histórico de ações)</li>
              <li>Dados de pagamento processados pelo Asaas</li>
            </ul>

            <h3 className="font-medium text-[#1E2A3A] mb-2 mt-4">
              2.2 Dados dos pacientes (inseridos pelas psicólogas)
            </h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Nome, e-mail, telefone e data de nascimento</li>
              <li>
                Informações de saúde: prontuários, anotações clínicas, transcrições de sessões
              </li>
              <li>Dados financeiros: valores de sessões e status de pagamentos</li>
            </ul>
            <p className="mt-3">
              Esses dados são classificados como <strong>dados sensíveis</strong> pela LGPD (art. 11)
              por envolverem informações de saúde.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">3. Para que usamos os dados</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Prestação do serviço de gestão clínica —{" "}
                <span className="text-[#1E2A3A]/60">Base legal: Execução de contrato (art. 7º, V)</span>
              </li>
              <li>
                Processamento de pagamentos —{" "}
                <span className="text-[#1E2A3A]/60">Base legal: Execução de contrato (art. 7º, V)</span>
              </li>
              <li>
                Transcrição de sessões com IA —{" "}
                <span className="text-[#1E2A3A]/60">
                  Base legal: Legítimo interesse + consentimento (art. 7º, IX e art. 11, II, a)
                </span>
              </li>
              <li>
                Envio de e-mails transacionais —{" "}
                <span className="text-[#1E2A3A]/60">Base legal: Execução de contrato (art. 7º, V)</span>
              </li>
              <li>
                Logs de auditoria e segurança —{" "}
                <span className="text-[#1E2A3A]/60">Base legal: Legítimo interesse (art. 7º, IX)</span>
              </li>
              <li>
                Cumprimento de obrigações legais —{" "}
                <span className="text-[#1E2A3A]/60">Base legal: Obrigação legal (art. 7º, II)</span>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              4. Com quem compartilhamos os dados
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#D4C5C0]">
                    <th className="text-left py-2 pr-4 text-[#1E2A3A]/60 font-medium">Fornecedor</th>
                    <th className="text-left py-2 pr-4 text-[#1E2A3A]/60 font-medium">Finalidade</th>
                    <th className="text-left py-2 text-[#1E2A3A]/60 font-medium">País</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4C5C0]/50">
                  <tr>
                    <td className="py-2.5 pr-4">Supabase (PostgreSQL)</td>
                    <td className="py-2.5 pr-4 text-[#1E2A3A]/70">Armazenamento de dados</td>
                    <td className="py-2.5 text-[#1E2A3A]/70">EUA</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">OpenAI</td>
                    <td className="py-2.5 pr-4 text-[#1E2A3A]/70">Transcrição e resumo de sessões com IA</td>
                    <td className="py-2.5 text-[#1E2A3A]/70">EUA</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Asaas</td>
                    <td className="py-2.5 pr-4 text-[#1E2A3A]/70">Processamento de pagamentos</td>
                    <td className="py-2.5 text-[#1E2A3A]/70">Brasil</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Resend</td>
                    <td className="py-2.5 pr-4 text-[#1E2A3A]/70">Envio de e-mails transacionais</td>
                    <td className="py-2.5 text-[#1E2A3A]/70">EUA</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Vercel</td>
                    <td className="py-2.5 pr-4 text-[#1E2A3A]/70">Hospedagem da plataforma</td>
                    <td className="py-2.5 text-[#1E2A3A]/70">EUA</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4">
              Não vendemos, alugamos ou compartilhamos dados com terceiros para fins de marketing.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              5. Por quanto tempo guardamos os dados
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Dados da psicóloga (conta ativa): Enquanto a conta estiver ativa</li>
              <li>Dados da psicóloga (conta cancelada): 30 dias após solicitação de exclusão</li>
              <li>
                Prontuários e dados de pacientes: Conforme determinação do CFP + até 30 dias após
                exclusão da conta
              </li>
              <li>Logs de auditoria: 5 anos</li>
              <li>Dados de pagamento: 5 anos (obrigação fiscal)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              6. Seus direitos como titular
            </h2>
            <p>Nos termos do art. 18 da LGPD, você tem direito a:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Confirmação e acesso aos seus dados</li>
              <li>Correção de dados incompletos ou desatualizados</li>
              <li>Anonimização ou exclusão de dados desnecessários</li>
              <li>Portabilidade (disponível em Configurações → Privacidade)</li>
              <li>Revogação do consentimento</li>
              <li>Oposição ao tratamento</li>
            </ul>
            <p className="mt-3">
              Para exercer seus direitos: <strong>[EMAIL]</strong>
              <br />
              Prazo de resposta: até 15 dias úteis.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">7. Segurança dos dados</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Criptografia em trânsito (HTTPS/TLS) e em repouso</li>
              <li>Autenticação segura com tokens JWT</li>
              <li>Controle de acesso por linha (Row Level Security) no banco de dados</li>
              <li>Logs de auditoria de todos os acessos a dados sensíveis</li>
              <li>Mecanismos de proteção contra acessos automatizados</li>
              <li>Isolamento de dados por profissional</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">8. Cookies</h2>
            <p>
              Utilizamos apenas cookies essenciais para autenticação e sessão.
              Não utilizamos cookies de rastreamento ou publicidade.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              9. Alterações nesta política
            </h2>
            <p>
              Notificaremos as usuárias por e-mail sobre alterações relevantes
              com antecedência mínima de 15 dias.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              10. Contato e reclamações
            </h2>
            <p>
              E-mail: <strong>[EMAIL]</strong>
              <br />
              Endereço: <strong>[ENDEREÇO]</strong>
            </p>
            <p className="mt-3">
              Você também pode registrar reclamações perante a ANPD:{" "}
              <a
                href="https://www.gov.br/anpd"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#C9847A] hover:underline underline-offset-4"
              >
                www.gov.br/anpd
              </a>
            </p>
          </section>

        </div>

        <div className="mt-12 pt-8 border-t border-[#D4C5C0]">
          <p className="text-xs text-[#1E2A3A]/35 text-center">
            Vita Sessio — Plataforma de gestão clínica
          </p>
        </div>
      </div>
    </div>
  );
}
