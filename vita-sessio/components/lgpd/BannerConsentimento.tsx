"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

// Incrementar quando adicionar novas categorias de cookies (ex: analytics, publicidade)
const VERSAO_COOKIES = "1.0";
const CHAVE_STORAGE = "vita-sessio-cookies-v" + VERSAO_COOKIES;

export function BannerConsentimento() {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    // Exibe o banner se o usuário ainda não foi informado sobre esta versão
    const aceito = localStorage.getItem(CHAVE_STORAGE);
    if (!aceito) setVisivel(true);
  }, []);

  function dispensar() {
    // Registra que o usuário foi informado sobre os cookies desta versão
    localStorage.setItem(
      CHAVE_STORAGE,
      JSON.stringify({
        versao: VERSAO_COOKIES,
        cientes: ["essenciais"],
        registradoEm: new Date().toISOString(),
      })
    );
    setVisivel(false);
  }

  if (!visivel) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 md:p-6">
      <div className="max-w-2xl mx-auto bg-white border border-[#D4C5C0]/60 rounded-xl shadow-lg p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex-1">
          <p className="text-sm text-[#1E2A3A]/70 leading-relaxed">
            Usamos apenas{" "}
            <strong className="text-[#1E2A3A]">cookies essenciais</strong>{" "}
            para autenticação. Nada de rastreamento ou publicidade. Saiba mais.{" "}
            {/* Quando adicionar analytics/publicidade, adicionar aqui:
                "Utilizamos também cookies de [categoria] para [finalidade].
                 Você pode gerenciar suas preferências abaixo." */}
            <Link
              href="/politica-de-privacidade"
              className="underline hover:text-[#C9847A] transition-colors"
            >
              Saiba mais
            </Link>
            .
          </p>
        </div>

        {/* Botão de ciência — não é "aceitar/recusar" pois cookies essenciais não requerem consentimento */}
        <button
          onClick={dispensar}
          className="shrink-0 px-4 py-2 text-sm font-medium bg-[#1E2A3A] text-white rounded-lg hover:bg-[#1E2A3A]/90 transition-colors"
        >
          Entendi
        </button>

        {/* ESTRUTURA PARA O FUTURO — descomentar ao adicionar analytics/publicidade:
        <div className="w-full flex flex-col gap-2 mt-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked disabled /> Essenciais (obrigatório)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" id="analytics" /> Analytics
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" id="publicidade" /> Publicidade
          </label>
          <button onClick={salvarPreferencias}>Salvar preferências</button>
        </div>
        */}
      </div>
    </div>
  );
}
