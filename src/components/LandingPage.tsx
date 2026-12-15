import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthModal, AuthMode } from './AuthModal';

interface LandingPageProps {
  /** Quando o fundador pré-visualiza a página comercial, mostra uma barra para voltar */
  previewMode?: boolean;
  onExitPreview?: () => void;
}

/**
 * Página comercial do Trama. O conteúdo é a landing estática em /public/landing.html
 * (a mesma publicada fora do app), carregada num iframe do mesmo domínio.
 * Os botões [data-app] abrem a janela de login do próprio app (Google ou e-mail e senha).
 * O login acontece na janela do app, e não dentro do iframe, para o navegador não bloquear o pop-up do Google.
 */
export const LandingPage: React.FC<LandingPageProps> = ({ previewMode = false, onExitPreview }) => {
  const { pendingVerificationUser } = useAuth();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const previewRef = useRef({ previewMode, onExitPreview });
  previewRef.current = { previewMode, onExitPreview };

  const wireFrame = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    if (!doc) return;
    doc.querySelectorAll<HTMLElement>('[data-app]').forEach((el) => {
      if (el.dataset.wired) return;
      el.dataset.wired = '1';
      el.addEventListener('click', (event) => {
        event.preventDefault();
        const { previewMode: inPreview, onExitPreview: exit } = previewRef.current;
        if (inPreview && exit) {
          exit();
          return;
        }
        const isLogin = /entrar|login/i.test(el.textContent ?? '');
        setAuthMode(isLogin ? 'login' : 'signup');
        setAuthOpen(true);
      });
    });
    setLoaded(true);
  }, []);

  useEffect(() => {
    document.title = 'Trama — A lousa estratégica de quem desenha funis para vender';
  }, []);

  // Conta criada com e-mail e ainda sem confirmação: mantém a janela aberta no passo de verificação.
  useEffect(() => {
    if (pendingVerificationUser) setAuthOpen(true);
  }, [pendingVerificationUser]);

  return (
    <div className="fixed inset-0 z-0 bg-[#0a0a0a]">
      <iframe
        ref={frameRef}
        src="/landing.html"
        title="Trama — página inicial"
        onLoad={wireFrame}
        className={`h-full w-full border-0 transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />

      {previewMode && onExitPreview && (
        <button
          type="button"
          onClick={onExitPreview}
          className="glass-bar fixed bottom-5 left-1/2 z-50 inline-flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-zinc-100 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Pré-visualização da página comercial · Voltar ao workspace
        </button>
      )}

      <AuthModal open={authOpen} initialMode={authMode} onClose={() => setAuthOpen(false)} />
    </div>
  );
};

export default LandingPage;
