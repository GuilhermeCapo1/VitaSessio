import Link from "next/link";

export const metadata = {
  title: "Termos de Uso — Vita Sessio",
};

export default function PaginaTermosDeUso() {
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
          Termos de Uso
        </h1>
        <p className="text-sm text-[#1E2A3A]/50 mb-10">
          Última atualização: 27 de maio de 2026
        </p>

        <div className="prose prose-sm max-w-none text-[#1E2A3A]/80 space-y-8">

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">1. Aceitação</h2>
            <p>
              Ao criar uma conta no Vita Sessio, você concorda com estes Termos de Uso.
              Se não concordar, não utilize a plataforma.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">2. O serviço</h2>
            <p>O Vita Sessio oferece:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Agendamento de sessões</li>
              <li>Registro de prontuários clínicos</li>
              <li>Transcrição e resumo de sessões com Inteligência Artificial</li>
              <li>Gestão financeira e cobrança via PIX</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              3. Responsabilidades da psicóloga
            </h2>
            <p>A psicóloga é responsável por:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Manter suas credenciais de acesso em sigilo</li>
              <li>
                Obter o consentimento dos pacientes antes de inserir seus dados na plataforma
              </li>
              <li>Garantir conformidade com as resoluções do CFP</li>
              <li>
                Informar os pacientes sobre o uso de IA para transcrição de sessões
              </li>
              <li>Manter seus dados cadastrais atualizados</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              4. Responsabilidades do Vita Sessio
            </h2>
            <p>O Vita Sessio é responsável por:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Disponibilizar a plataforma com disponibilidade mínima de 99% ao mês</li>
              <li>Proteger os dados conforme a Política de Privacidade</li>
              <li>
                Notificar a psicóloga em caso de incidentes de segurança no prazo legal
              </li>
              <li>
                Não acessar o conteúdo clínico dos prontuários, salvo por determinação judicial
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              5. Uso de Inteligência Artificial
            </h2>
            <p>
              A funcionalidade de transcrição utiliza a API da OpenAI. Ao usar essa
              funcionalidade, a psicóloga confirma que:
            </p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Obteve o consentimento do paciente para gravação e processamento por IA</li>
              <li>Compreende que o conteúdo é enviado à OpenAI para processamento</li>
              <li>
                É responsável por revisar o conteúdo gerado antes de salvar no prontuário
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              6. Dados e privacidade
            </h2>
            <p>
              O tratamento de dados é regido pela nossa{" "}
              <Link
                href="/politica-de-privacidade"
                className="text-[#C9847A] hover:underline underline-offset-4"
              >
                Política de Privacidade
              </Link>{" "}
              e pelo Acordo de Processamento de Dados (DPA), parte integrante destes Termos.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              7. Pagamento e cancelamento
            </h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Cobrança mensal no cartão cadastrado</li>
              <li>Cancelamento disponível a qualquer momento nas Configurações</li>
              <li>Conta ativa até o fim do período pago após cancelamento</li>
              <li>Dados disponíveis para exportação por 30 dias após o cancelamento</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              8. Limitação de responsabilidade
            </h2>
            <p>O Vita Sessio não se responsabiliza por:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Decisões clínicas tomadas com base em sugestões geradas por IA</li>
              <li>Perda de dados por ação da própria usuária</li>
              <li>Indisponibilidade de serviços de terceiros (Supabase, OpenAI, Asaas)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">
              9. Vigência e rescisão
            </h2>
            <p>
              Podemos suspender o acesso em caso de violação destes termos,
              com notificação prévia de 15 dias, salvo em casos de violação grave.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[#1E2A3A] mb-3">10. Foro</h2>
            <p>
              Fica eleito o foro da comarca de São Paulo/SP para resolução de conflitos.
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
