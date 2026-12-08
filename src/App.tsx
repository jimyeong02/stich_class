/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { AuthHeader } from './components/AuthHeader';
import { SharedFooter } from './components/SharedFooter';
import { SharedHeader } from './components/SharedHeader';
import { auth } from './firebase';
import { AccountPage } from './pages/AccountPage';
import { ChatbotPage } from './pages/ChatbotPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ensureUserProfile } from './services/firestoreService';
import { AppRoute, UserSession } from './types';
import { clearSavedMessages, clearSession } from './utils/authStorage';

function routeFromPathname(pathname: string): AppRoute {
  if (pathname === '/chat' || pathname === '/chatbot') return 'chat';
  if (pathname === '/login') return 'login';
  if (pathname === '/register') return 'register';
  if (pathname === '/account') return 'account';
  return 'landing';
}

function pathnameFromRoute(route: AppRoute): string {
  switch (route) {
    case 'chat':
      return '/chat';
    case 'login':
      return '/login';
    case 'register':
      return '/register';
    case 'account':
      return '/account';
    default:
      return '/';
  }
}

function titleFromRoute(route: AppRoute): string {
  switch (route) {
    case 'chat':
      return '학습 상담 챗봇 — chatbot';
    case 'login':
      return '로그인 — chatbot';
    case 'register':
      return '회원가입 — chatbot';
    case 'account':
      return '계정 관리 — chatbot';
    default:
      return 'chatbot — 학습 상담 챗봇 웹 서비스';
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    routeFromPathname(window.location.pathname)
  );
  const [session, setSessionState] = useState<UserSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [initialChatQuery, setInitialChatQuery] = useState<string | undefined>(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    return q && q.trim() ? q.trim() : undefined;
  });

  useEffect(() => {
    document.title = titleFromRoute(route);
  }, [route]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(routeFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const hasGoogle = firebaseUser.providerData.some(
          (p) => p.providerId === 'google.com'
        );
        const mappedSession: UserSession = {
          uid: firebaseUser.uid,
          name:
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            '학습자',
          email: firebaseUser.email || '',
          emailVerified: firebaseUser.emailVerified,
          provider: hasGoogle ? 'google' : 'password',
        };
        setSessionState(mappedSession);
        if (firebaseUser.emailVerified) {
          void ensureUserProfile(firebaseUser).catch(() => {});
        }
      } else {
        setSessionState(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const navigate = (nextRoute: AppRoute, query?: string) => {
    const nextPath = pathnameFromRoute(nextRoute);
    const fullPath =
      nextRoute === 'chat' && query
        ? `${nextPath}?q=${encodeURIComponent(query)}`
        : nextPath;

    if (window.location.pathname + window.location.search !== fullPath) {
      window.history.pushState({}, '', fullPath);
    }

    if (nextRoute === 'chat' && query) {
      setInitialChatQuery(query);
    }

    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore signOut failure
    }
    clearSession();
    setSessionState(null);
    if (route === 'account') {
      navigate('landing');
    }
  };

  const isAuthScreen = route === 'login' || route === 'register';

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-dark-surface via-dark-surface-container-low to-dark-surface text-dark-on-surface font-body">
      {isAuthScreen ? (
        <AuthHeader onNavigate={(r) => navigate(r)} />
      ) : (
        <SharedHeader
          currentRoute={route}
          session={session}
          onNavigate={navigate}
          onLogout={() => void handleLogout()}
        />
      )}

      {!authReady ? (
        <main className="flex-1 flex items-center justify-center px-page-margin py-12">
          <p className="font-body text-body-md text-dark-on-surface-variant">
            계정 상태를 확인하고 있습니다...
          </p>
        </main>
      ) : (
        <>
          {route === 'landing' && (
            <LandingPage session={session} onNavigate={navigate} />
          )}

          {route === 'chat' && (
            <ChatbotPage
              session={session}
              initialQuery={initialChatQuery}
              onClearInitialQuery={() => setInitialChatQuery(undefined)}
            />
          )}

          {route === 'login' && (
            <LoginPage
              onLoginSuccess={(userSession, nextRoute) => {
                setSessionState(userSession);
                navigate(nextRoute);
              }}
              onNavigate={(r) => navigate(r)}
            />
          )}

          {route === 'register' && (
            <RegisterPage
              onRegisterSuccess={(userSession) => {
                setSessionState(userSession);
                navigate('chat');
              }}
              onNavigate={(r) => navigate(r)}
            />
          )}

          {route === 'account' && (
            <AccountPage
              session={session}
              onNavigate={(r) => navigate(r)}
              onSessionUpdate={(updated) => setSessionState(updated)}
              onAccountDeleted={() => {
                clearSession();
                clearSavedMessages();
                setSessionState(null);
                navigate('landing');
              }}
            />
          )}
        </>
      )}

      {!isAuthScreen && (
        <SharedFooter currentRoute={route} onNavigate={(r) => navigate(r)} />
      )}
    </div>
  );
}
