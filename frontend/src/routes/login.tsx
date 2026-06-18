import { createFileRoute, redirect } from '@tanstack/react-router';
import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { isAuthenticated } from '@/lib/auth/session';
import { ArrowRight, Mail, Lock, Loader2 } from 'lucide-react';
import logoLongo from '@/logo-dorta-longo.png';
import logoSimbolo from '@/logo-dorta-simbolo.png';
import { DEFAULT_REDIRECTS } from '@/lib/constants/routes';
import { getCopyrightText } from '@/lib/constants/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/login')({
  component: LoginPage,
  beforeLoad: () => {
    if (typeof window !== 'undefined' && isAuthenticated()) {
      throw redirect({ to: DEFAULT_REDIRECTS.authenticated });
    }
  },
});

function LoginPage() {
  const { login, isLoggingIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    login({ email, password });
  };

  return (
    <div className="bg-background text-foreground-muted antialiased h-screen w-screen overflow-hidden flex items-center justify-center p-4 sm:p-8 relative">
      {/* Atmosfera dourada sutil */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] rounded-full blur-[120px] pointer-events-none"
        style={{ backgroundColor: 'hsl(35 44% 45% / 0.12)' }}
      />

      {/* Card central */}
      <div className="w-full max-w-[1100px] h-full max-h-[700px] grid lg:grid-cols-2 bg-card border border-border rounded-2xl overflow-hidden relative z-10 glow-ambient">
        {/* Lado esquerdo: formulário */}
        <div className="flex flex-col justify-between p-8 sm:p-12 border-b lg:border-b-0 lg:border-r border-border">
          {/* Logo da clínica */}
          <img
            src={logoLongo}
            alt="Dr. Daniel Dorta"
            className="h-12 w-auto self-start"
          />

          {/* Formulário */}
          <div className="w-full max-w-sm mx-auto space-y-6 my-auto py-8">
            <div className="space-y-2">
              <h1 className="text-2xl font-medium tracking-tight text-foreground">
                Bem-vindo de volta
              </h1>
              <p className="text-sm text-muted-foreground">
                Acesse o painel de acompanhamento dos seus pacientes.
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleLogin}>
              {/* E-mail */}
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs text-foreground-muted">
                  E-mail
                </Label>
                <div className="relative group">
                  <Input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pr-10"
                    placeholder="voce@clinica.com.br"
                    required
                  />
                  <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none opacity-0 group-focus-within:opacity-100 transition-opacity">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
              </div>

              {/* Senha */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="password"
                  className="text-xs text-foreground-muted"
                >
                  Senha
                </Label>
                <div className="relative group">
                  <Input
                    type="password"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                    placeholder="••••••••"
                    required
                  />
                  <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none opacity-0 group-focus-within:opacity-100 transition-opacity">
                    <Lock className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
              </div>

              {/* Botão entrar */}
              <Button type="submit" disabled={isLoggingIn} className="w-full">
                {isLoggingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Entrando...
                  </>
                ) : (
                  <>
                    Entrar
                    <ArrowRight className="w-4 h-4 opacity-60" />
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* Rodapé */}
          <div className="flex items-center text-xs text-foreground-subtle">
            <p>{getCopyrightText()}</p>
          </div>
        </div>

        {/* Lado direito: marca */}
        <div className="hidden lg:flex flex-col items-center justify-center relative overflow-hidden bg-sidebar">
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] rounded-full blur-[90px] pointer-events-none"
            style={{ backgroundColor: 'hsl(35 44% 50% / 0.1)' }}
          />
          <div className="relative z-10 flex flex-col items-center gap-8 px-12 text-center">
            <img src={logoSimbolo} alt="" className="w-28 h-28" />
            <div className="space-y-3">
              <h2 className="text-xl font-medium text-foreground tracking-wide">
                DR. DANIEL DORTA
              </h2>
              <p
                className="text-xs tracking-[0.2em]"
                style={{ color: 'hsl(35 44% 61%)' }}
              >
                EMAGRECIMENTO E REPOSIÇÃO HORMONAL
              </p>
              <p className="text-sm text-muted-foreground max-w-xs pt-2">
                Acompanhe a saúde dos seus pacientes com ciência e cuidado
                humano.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
