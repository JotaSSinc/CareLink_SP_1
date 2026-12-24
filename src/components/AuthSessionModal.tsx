import { useEffect, useState, type FormEvent } from 'react';
import {
  getSupabasePublicClientConfig,
  signInWithSupabasePassword,
  signUpWithSupabasePassword,
} from '../lib/carelinkApi';

export interface AuthSessionModalProps {
  open: boolean;
  initialRole?: 'family_pf' | 'professional' | 'company_pj';
  onClose: () => void;
  onAuthenticated: (session: {
    accessToken: string;
    userId: string;
    displayName: string;
    role: 'family_pf' | 'professional' | 'company_pj';
  }) => void;
}

export function AuthSessionModal({
  open,
  initialRole = 'family_pf',
  onClose,
  onAuthenticated,
}: AuthSessionModalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [role, setRole] = useState<'family_pf' | 'professional' | 'company_pj'>(initialRole);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    setRole(initialRole);
  }, [initialRole]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const publicConfig = getSupabasePublicClientConfig();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!publicConfig.configured) {
      setErrorMsg(
        'Entrada de conta ainda não configurada neste servidor. Confira o endereço público do projeto.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (authMode === 'login') {
        const res = await signInWithSupabasePassword({
          email,
          password,
          fallbackRole: role,
        });
        if (!res.ok) {
          setErrorMsg(res.userMessage);
          return;
        }
        if (res.accessToken) {
          const fallbackName = email.split('@')[0] || 'Conta verificada';
          onAuthenticated({
            accessToken: res.accessToken,
            userId: res.userId,
            displayName: fallbackName,
            role: res.role,
          });
        }
        return;
      }

      const res = await signUpWithSupabasePassword({
        email,
        password,
        displayName,
        role,
      });
      if (!res.ok) {
        setErrorMsg(res.userMessage);
        return;
      }
      if (res.needsEmailConfirmation || !res.accessToken) {
        setInfoMsg(
          'Conta criada! Confira seu e-mail para confirmar o cadastro e depois entre com sua senha.'
        );
        setAuthMode('login');
        return;
      }
      onAuthenticated({
        accessToken: res.accessToken,
        userId: res.userId,
        displayName: displayName.trim() || 'Conta verificada',
        role: res.role,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Entrar na sua conta CareLink SP"
    >
      <div
        className="carelink-sheet-enter w-full sm:max-w-md bg-white dark:bg-[#1e1927] border border-black/[0.08] dark:border-white/[0.1] rounded-t-[28px] sm:rounded-[28px] max-h-[92dvh] overflow-y-auto p-6 space-y-4 shadow-2xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#785daa] dark:text-[#c8b1ec]">
              Acesso protegido
            </p>
            <h2 className="font-display text-xl font-extrabold text-[#2f2640] dark:text-white tracking-[-0.025em]">
              {authMode === 'login' ? 'Entrar na sua conta' : 'Criar conta CareLink SP'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de entrada"
            className="min-w-[44px] min-h-[44px] px-3 rounded-full bg-[#f3edfd] dark:bg-white/[0.07] text-[#2f2640] dark:text-white text-xs font-semibold hover:bg-[#e8e5f1] dark:hover:bg-white/[0.12] cursor-pointer"
          >
            Fechar
          </button>
        </div>

        <div
          className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#f3edfd] dark:bg-white/[0.05]"
          role="tablist"
          aria-label="Modo de acesso"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authMode === 'login'}
            onClick={() => {
              setAuthMode('login');
              setErrorMsg(null);
            }}
            className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              authMode === 'login'
                ? 'bg-white dark:bg-[#1a1628] text-[#2f2640] dark:text-white shadow-sm'
                : 'text-[#645b76] dark:text-[#bab3cb]'
            }`}
          >
            Já tenho conta
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authMode === 'signup'}
            onClick={() => {
              setAuthMode('signup');
              setErrorMsg(null);
            }}
            className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              authMode === 'signup'
                ? 'bg-white dark:bg-[#1a1628] text-[#2f2640] dark:text-white shadow-sm'
                : 'text-[#645b76] dark:text-[#bab3cb]'
            }`}
          >
            Criar conta
          </button>
        </div>

        {!publicConfig.configured && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-[#fef3c7] dark:bg-[#3b2906] text-[#78350f] dark:text-[#fde68a] text-xs leading-relaxed"
          >
            Configuração pública de autenticação pendente neste ambiente. A busca aberta na vitrine continua funcionando normalmente.
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-[#fef2f2] dark:bg-[#3b0f18] text-[#991b1b] dark:text-[#fecaca] text-xs leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-[#f3e8ff] dark:bg-[#2a1242] text-[#5b21b6] dark:text-[#ded0f6] text-xs leading-relaxed"
          >
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {authMode === 'signup' && (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="carelink-auth-role"
                  className="block text-xs font-semibold text-[#2f2640] dark:text-[#f5f5f8]"
                >
                  Como você usa a plataforma?
                </label>
                <select
                  id="carelink-auth-role"
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as 'family_pf' | 'professional' | 'company_pj')
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#f3edfd] dark:bg-white/[0.06] border border-black/[0.1] dark:border-white/[0.14] text-sm text-[#2f2640] dark:text-white"
                >
                  <option value="family_pf">Família buscando cuidado (grátis)</option>
                  <option value="professional">Profissional de saúde (60 dias grátis)</option>
                  <option value="company_pj">Clínica ou ILPI (R$ 100/mês)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="carelink-auth-name"
                  className="block text-xs font-semibold text-[#2f2640] dark:text-[#f5f5f8]"
                >
                  Nome de exibição
                </label>
                <input
                  id="carelink-auth-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ex.: Ana Paula S."
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#f3edfd] dark:bg-white/[0.06] border border-black/[0.1] dark:border-white/[0.14] text-sm text-[#2f2640] dark:text-white"
                />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="carelink-auth-email"
              className="block text-xs font-semibold text-[#2f2640] dark:text-[#f5f5f8]"
            >
              E-mail
            </label>
            <input
              id="carelink-auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#f3edfd] dark:bg-white/[0.06] border border-black/[0.1] dark:border-white/[0.14] text-sm text-[#2f2640] dark:text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="carelink-auth-password"
              className="block text-xs font-semibold text-[#2f2640] dark:text-[#f5f5f8]"
            >
              Senha
            </label>
            <input
              id="carelink-auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#f3edfd] dark:bg-white/[0.06] border border-black/[0.1] dark:border-white/[0.14] text-sm text-[#2f2640] dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-5 py-3 rounded-full carelink-gel-emblem text-white text-sm font-semibold shadow-[0_8px_22px_rgba(120,93,170,0.28)] hover:opacity-95 disabled:opacity-60 active:scale-[0.98] carelink-spring cursor-pointer"
          >
            {submitting
              ? 'Verificando...'
              : authMode === 'login'
              ? 'Entrar com segurança'
              : 'Criar minha conta'}
          </button>
        </form>

        <p className="text-[11px] text-[#645b76] dark:text-[#bab3cb] leading-relaxed">
          Sua sessão fica protegida apenas em memória durante a visita e é limpa automaticamente ao sair.
        </p>
      </div>
    </div>
  );
}
