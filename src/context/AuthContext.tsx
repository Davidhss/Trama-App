import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

interface AuthContextValue {
  /** Usuário liberado para usar o app (Google, ou e-mail já verificado). */
  user: User | null;
  /** Conta de e-mail/senha criada mas ainda sem o e-mail confirmado. */
  pendingVerificationUser: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  resendVerification: () => Promise<boolean>;
  /** Recarrega o usuário e libera o app se o e-mail já foi confirmado. */
  checkVerification: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Modo demonstração local (somente em `npm run dev`, com `?demo` na URL): sem Firebase, dados de exemplo. */
export const DEMO_MODE =
  import.meta.env.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo');

const DEMO_USER = {
  uid: 'demo-local',
  displayName: 'Demo Trama',
  email: 'demo@trama.local',
  photoURL: null,
  emailVerified: true,
} as unknown as User;

function isPasswordOnly(u: User): boolean {
  return u.providerData.length > 0 && u.providerData.every((p) => p.providerId === 'password');
}

/** Regras do Firestore exigem e-mail verificado; contas de senha só entram depois de confirmar o link. */
function needsVerification(u: User | null): boolean {
  return Boolean(u && !u.emailVerified && isPasswordOnly(u));
}

function translateAuthError(err: unknown): string | null {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null;
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela do Google. Permita pop-ups para este site ou entre com e-mail e senha.';
    case 'auth/invalid-email':
      return 'Este e-mail não parece válido.';
    case 'auth/missing-password':
      return 'Digite sua senha.';
    case 'auth/weak-password':
      return 'Use uma senha com pelo menos 6 caracteres.';
    case 'auth/email-already-in-use':
      return 'Já existe uma conta com este e-mail. Entre com sua senha (ou com o Google, se criou a conta por lá).';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return 'E-mail ou senha incorretos. Se você criou a conta com o Google, use "Continuar com Google".';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.';
    case 'auth/network-request-failed':
      return 'Sem conexão com o servidor. Verifique sua internet.';
    case 'auth/operation-not-allowed':
      return 'O login por e-mail e senha ainda não está ativado no Firebase deste projeto.';
    case 'auth/unauthorized-domain':
      return `O domínio "${window.location.hostname}" não está autorizado no Firebase. Abra o app em http://localhost:3000 ou adicione "${window.location.hostname}" em Authentication → Settings → Authorized domains.`;
    default:
      return 'Não foi possível concluir. Tente novamente.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rawUser, setRawUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [, setVerifyTick] = useState(0);

  useEffect(() => {
    if (DEMO_MODE) {
      setRawUser(DEMO_USER);
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setRawUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const run = useCallback(async (fn: () => Promise<void>): Promise<boolean> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await fn();
      return true;
    } catch (err) {
      setAuthError(translateAuthError(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInWithGoogle = useCallback(
    () => run(async () => void (await signInWithPopup(auth, googleProvider))),
    [run]
  );

  const signInWithEmail = useCallback(
    (email: string, password: string) =>
      run(async () => void (await signInWithEmailAndPassword(auth, email.trim(), password))),
    [run]
  );

  const signUpWithEmail = useCallback(
    (name: string, email: string, password: string) =>
      run(async () => {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim().slice(0, 120) });
        }
        await sendEmailVerification(cred.user, { url: `${window.location.origin}/?verificado=1` });
        setVerifyTick((t) => t + 1);
      }),
    [run]
  );

  const resetPassword = useCallback(
    (email: string) => run(async () => sendPasswordResetEmail(auth, email.trim())),
    [run]
  );

  const resendVerification = useCallback(
    () =>
      run(async () => {
        if (auth.currentUser)
          await sendEmailVerification(auth.currentUser, { url: `${window.location.origin}/?verificado=1` });
      }),
    [run]
  );

  const checkVerification = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return false;
    await current.reload();
    if (!current.emailVerified) {
      setAuthError('Ainda não encontramos a confirmação. Abra o link enviado para o seu e-mail.');
      return false;
    }
    // Força um token novo com email_verified = true antes de liberar o acesso ao Firestore.
    await current.getIdToken(true);
    setAuthError(null);
    setRawUser(auth.currentUser);
    setVerifyTick((t) => t + 1);
    return true;
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const pending = needsVerification(rawUser);

  return (
    <AuthContext.Provider
      value={{
        user: pending ? null : rawUser,
        pendingVerificationUser: pending ? rawUser : null,
        authReady,
        signingIn,
        authError,
        clearAuthError,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        resendVerification,
        checkVerification,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider');
  }
  return ctx;
}
