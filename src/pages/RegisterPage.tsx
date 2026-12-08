import React, { useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { ensureUserProfile } from '../services/firestoreService';
import { AppRoute, UserSession } from '../types';
import { getFirebaseAuthErrorMessage } from '../utils/firebaseAuthErrors';

interface RegisterPageProps {
  onRegisterSuccess: (session: UserSession) => void;
  onNavigate: (route: AppRoute) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  onRegisterSuccess,
  onNavigate,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const passwordConfirmRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setErrorMessage('이름을 입력해 주세요.');
      nameRef.current?.focus();
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('올바른 이메일 주소를 입력해 주세요.');
      emailRef.current?.focus();
      return;
    }

    if (!password || password.length < 8) {
      setErrorMessage('비밀번호는 8자 이상 입력해 주세요.');
      passwordRef.current?.focus();
      return;
    }

    if (password !== passwordConfirm) {
      setErrorMessage('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      passwordConfirmRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      const user = credential.user;
      await updateProfile(user, { displayName: trimmedName });
      try {
        await sendEmailVerification(user);
      } catch {
        // Non-blocking verification email send
      }
      await ensureUserProfile(user, trimmedName);

      const sessionUser: UserSession = {
        uid: user.uid,
        name: trimmedName,
        email: user.email || trimmedEmail,
        emailVerified: user.emailVerified,
        provider: 'password',
      };
      onRegisterSuccess(sessionUser);
    } catch (error) {
      setErrorMessage(getFirebaseAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleRegister = async () => {
    if (isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const user = credential.user;
      await ensureUserProfile(user);

      const sessionUser: UserSession = {
        uid: user.uid,
        name: user.displayName || user.email?.split('@')[0] || '학습자',
        email: user.email || '',
        emailVerified: user.emailVerified,
        provider: 'google',
      };
      onRegisterSuccess(sessionUser);
    } catch (error) {
      setErrorMessage(getFirebaseAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center px-page-margin py-12">
      <article className="w-full max-w-md p-8 rounded bg-dark-surface-container-lowest border border-dark-outline-variant flex flex-col gap-6">
        <header className="flex flex-col gap-1.5">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            회원가입
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            간단한 정보를 입력하고 chatbot 학습 상담을 시작해 보세요.
          </p>
        </header>

        <form id="register-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {errorMessage && (
            <div
              id="register-error"
              role="alert"
              className="px-3.5 py-2.5 rounded bg-dark-error-container text-dark-on-error-container font-body text-body-sm"
            >
              {errorMessage}
            </div>
          )}

          {/* Name Input */}
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">이름</span>
            <input
              ref={nameRef}
              id="reg-name"
              type="text"
              required
              disabled={isSubmitting}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="김민지"
              className="w-full px-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant/60 font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary transition-colors duration-state-change"
            />
          </label>

          {/* Email Input */}
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">이메일</span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-title-md text-dark-on-surface-variant absolute left-3 pointer-events-none"
              >
                mail
              </span>
              <input
                ref={emailRef}
                id="reg-email"
                type="email"
                required
                disabled={isSubmitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="learner@catbot.kr"
                inputMode="email"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant/60 font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary transition-colors duration-state-change"
              />
            </div>
          </label>

          {/* Password Input */}
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">비밀번호</span>
            <input
              ref={passwordRef}
              id="reg-pw"
              type="password"
              required
              disabled={isSubmitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="영문, 숫자 포함 8자 이상"
              autoComplete="new-password"
              aria-describedby="reg-pw-hint"
              className="w-full px-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant/60 font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary transition-colors duration-state-change"
            />
            <span id="reg-pw-hint" className="font-body text-body-sm text-dark-on-surface-variant">
              안전한 계정 보호를 위해 8자 이상 입력해 주세요.
            </span>
          </label>

          {/* Password Confirm Input */}
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">비밀번호 확인</span>
            <input
              ref={passwordConfirmRef}
              id="reg-pw-confirm"
              type="password"
              required
              disabled={isSubmitting}
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              placeholder="비밀번호를 한 번 더 입력해 주세요"
              autoComplete="new-password"
              aria-describedby="reg-pw-confirm-hint"
              className="w-full px-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant/60 font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary transition-colors duration-state-change"
            />
            <span id="reg-pw-confirm-hint" className="font-body text-body-sm text-dark-on-surface-variant">
              입력한 비밀번호를 동일하게 입력해 주세요.
            </span>
          </label>

          <button type="submit" disabled={isSubmitting} className="catbot-uiverse-btn w-full mt-2">
            <span className="font-label text-label-lg">
              {isSubmitting ? '가입 처리 중...' : '가입 완료하기'}
            </span>
          </button>
        </form>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-dark-outline-variant" />
          <span className="font-body text-body-sm text-dark-on-surface-variant">또는</span>
          <div className="h-px flex-1 bg-dark-outline-variant" />
        </div>

        <button
          type="button"
          id="google-register-btn"
          disabled={isSubmitting}
          onClick={handleGoogleRegister}
          className="catbot-uiverse-btn w-full"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
            />
            <path
              fill="#34A853"
              d="M3.5 7.4l3.2 2.3C7.6 7.5 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 8.2 2.4 5 4.5 3.5 7.4z"
            />
            <path
              fill="#FBBC05"
              d="M12 21.6c2.5 0 4.7-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1-3.3 1-2.5 0-4.6-1.7-5.4-4l-3.2 2.5C5 19.5 8.2 21.6 12 21.6z"
            />
            <path
              fill="#4285F4"
              d="M21.2 12.2c0-.7-.1-1.3-.2-2H12v3.9h5.4c-.3 1.3-1.1 2.4-2.1 3.1l2.9 2.4c1.7-1.6 3-4 3-7.4z"
            />
          </svg>
          <span className="font-label text-label-lg">Google 계정으로 회원가입</span>
        </button>

        <footer className="pt-4 border-t border-dark-outline-variant flex items-center justify-center gap-2">
          <span className="font-body text-body-md text-dark-on-surface-variant">
            이미 계정이 있으신가요?
          </span>
          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('login');
            }}
            className="font-label text-label-lg text-dark-on-surface underline hover:text-dark-primary-container"
          >
            로그인
          </a>
        </footer>
      </article>
    </main>
  );
};
