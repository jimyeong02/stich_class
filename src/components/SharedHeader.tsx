import React from 'react';
import { AppRoute, UserSession } from '../types';

interface SharedHeaderProps {
  currentRoute: AppRoute;
  session: UserSession | null;
  onNavigate: (route: AppRoute, query?: string) => void;
  onLogout: () => void;
}

export const SharedHeader: React.FC<SharedHeaderProps> = ({
  currentRoute,
  session,
  onNavigate,
  onLogout,
}) => {
  const navItems: { route: AppRoute; label: string; href: string }[] = [
    { route: 'landing', label: '홈', href: '/' },
    { route: 'chat', label: '학습 상담', href: '/chat' },
    { route: 'account', label: '계정 관리', href: '/account' },
  ];

  const handleLinkClick = (e: React.MouseEvent, route: AppRoute) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <header className="border-b border-dark-outline-variant bg-dark-surface-container-lowest/90">
      <div className="max-w-6xl mx-auto px-page-margin h-16 flex items-center justify-between gap-6">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, 'landing')}
          className="flex items-center gap-2.5 text-dark-on-surface whitespace-nowrap shrink-0"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-dark-primary" aria-hidden="true" />
          <span className="font-headline text-headline-sm text-dark-on-surface">chatbot</span>
        </a>

        <nav aria-label="주 메뉴" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, item.route)}
                className={
                  isActive
                    ? 'font-label text-label-lg text-dark-on-surface border-b-2 border-dark-primary py-5 whitespace-nowrap shrink-0'
                    : 'font-label text-label-lg text-dark-on-surface-variant hover:text-dark-on-surface py-5 transition-colors duration-state-change whitespace-nowrap shrink-0'
                }
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {session ? (
            <>
              <a
                href="/account"
                onClick={(e) => handleLinkClick(e, 'account')}
                className="hidden sm:inline font-body text-body-sm text-dark-on-surface-variant hover:text-dark-primary-container transition-colors duration-state-change whitespace-nowrap"
              >
                {session.name || '학습자'}님
              </a>
              <button
                type="button"
                onClick={onLogout}
                className="catbot-uiverse-btn catbot-uiverse-btn--sm"
              >
                <span className="font-label text-label-lg">로그아웃</span>
              </button>
            </>
          ) : (
            <>
              <a
                href="/login"
                onClick={(e) => handleLinkClick(e, 'login')}
                className="catbot-uiverse-btn catbot-uiverse-btn--sm"
              >
                <span className="font-label text-label-lg">로그인</span>
              </a>
              <a
                href="/register"
                onClick={(e) => handleLinkClick(e, 'register')}
                className="catbot-uiverse-btn catbot-uiverse-btn--sm"
              >
                <span className="font-label text-label-lg">회원가입</span>
              </a>
            </>
          )}
        </div>
      </div>

      <nav
        aria-label="모바일 주 메뉴"
        className="md:hidden border-t border-dark-outline-variant px-page-margin py-2 flex items-center justify-center gap-6"
      >
        {navItems.map((item) => {
          const isActive = currentRoute === item.route;
          return (
            <a
              key={item.route}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={(e) => handleLinkClick(e, item.route)}
              className={
                isActive
                  ? 'font-label text-label-md text-dark-on-surface border-b-2 border-dark-primary py-1 whitespace-nowrap shrink-0'
                  : 'font-label text-label-md text-dark-on-surface-variant hover:text-dark-on-surface py-1 whitespace-nowrap shrink-0'
              }
            >
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
};
