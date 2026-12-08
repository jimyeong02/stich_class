import React from 'react';
import { AppRoute } from '../types';

interface SharedFooterProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export const SharedFooter: React.FC<SharedFooterProps> = ({ currentRoute, onNavigate }) => {
  const links: { route: AppRoute; label: string; href: string }[] =
    currentRoute === 'landing'
      ? [
          { route: 'chat', label: '학습 상담', href: '/chat' },
          { route: 'login', label: '로그인', href: '/login' },
          { route: 'account', label: '계정 관리', href: '/account' },
        ]
      : currentRoute === 'chat'
        ? [
            { route: 'landing', label: '홈', href: '/' },
            { route: 'login', label: '로그인', href: '/login' },
            { route: 'account', label: '계정 관리', href: '/account' },
          ]
        : [
            { route: 'landing', label: '홈', href: '/' },
            { route: 'chat', label: '학습 상담', href: '/chat' },
            { route: 'login', label: '로그인', href: '/login' },
          ];

  return (
    <footer className="border-t border-dark-outline-variant bg-dark-surface-container-lowest py-6">
      <div className="max-w-6xl mx-auto px-page-margin flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="font-body text-body-sm text-dark-on-surface-variant">
          © 2026 chatbot. 학습 상담 챗봇 웹 서비스.
        </span>
        <div className="flex items-center gap-6">
          {links.map((link) => (
            <a
              key={link.route}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(link.route);
              }}
              className="font-body text-body-sm text-dark-on-surface-variant hover:text-dark-on-surface transition-colors duration-state-change whitespace-nowrap"
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
};
