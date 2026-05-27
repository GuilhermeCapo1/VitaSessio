import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const rotasLivres = [
  '/politica-de-privacidade',
  '/termos-de-uso',
]

const rotasPublicas = [
  '/login',
  '/cadastro',
  '/esqueci-senha',
]

const rotasWebhook = ['/api/webhook/asaas']

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()
  const { pathname } = req.nextUrl

  // Webhooks passam sem verificação
  if (rotasWebhook.some((r) => pathname.startsWith(r))) {
    return res
  }

  // Rotas livres passam sempre — sem redirecionamento independente de autenticação
  if (rotasLivres.some((r) => pathname.startsWith(r))) {
    return res
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            res.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const estaLogado = !!user
  const eRotaPublica = rotasPublicas.some((r) => pathname.startsWith(r))

  // Logado tentando acessar login/cadastro → vai pro dashboard
  if (estaLogado && eRotaPublica) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  // Sem login tentando acessar rota protegida → vai pro login
  if (!estaLogado && !eRotaPublica) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  return res
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
