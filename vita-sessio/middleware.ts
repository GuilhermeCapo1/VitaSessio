import { NextRequest, NextResponse } from "next/server";

const rotasPublicas = ["/login", "/cadastro", "/esqueci-senha"];

function ehRotaPublica(pathname: string): boolean {
  return rotasPublicas.some((rota) => pathname.startsWith(rota));
}

function obterTokenAcesso(requisicao: NextRequest): string | undefined {
  const cookieSimples = requisicao.cookies.get("sb-access-token")?.value;
  if (cookieSimples) return cookieSimples;

  // Formato do cookie: sb-<project-ref>-auth-token
  const refProjeto = process.env.NEXT_PUBLIC_SUPABASE_URL
    ?.split("//")[1]
    ?.split(".")[0];

  if (!refProjeto) return undefined;

  const cookieCompleto = requisicao.cookies.get(`sb-${refProjeto}-auth-token`)?.value;
  return cookieCompleto;
}

export function middleware(requisicao: NextRequest) {
  const { pathname } = requisicao.nextUrl;

  const tokenAcesso = obterTokenAcesso(requisicao);
  const temSessao = !!tokenAcesso;

  if (!temSessao && !ehRotaPublica(pathname)) {
    const urlLogin = requisicao.nextUrl.clone();
    urlLogin.pathname = "/login";
    return NextResponse.redirect(urlLogin);
  }

  if (temSessao && (pathname === "/login" || pathname === "/cadastro")) {
    const urlDashboard = requisicao.nextUrl.clone();
    urlDashboard.pathname = "/dashboard";
    return NextResponse.redirect(urlDashboard);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
