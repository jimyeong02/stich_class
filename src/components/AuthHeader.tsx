import React from 'react';
import { AppRoute } from '../types';

interface AuthHeaderProps {
  onNavigate: (route: AppRoute) => void;
}

export const AuthHeader: React.FC<AuthHeaderProps> = ({ onNavigate }) => {
  const handleHomeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate('landing');
  };

  return (
    <header className="border-b border-dark-outline-variant bg-dark-surface-container-lowest/90">
      <div className="max-w-6xl mx-auto px-page-margin h-16 flex items-center justify-between">
        <a
          href="/"
          onClick={handleHomeClick}
          className="flex items-center gap-2.5 text-dark-on-surface whitespace-nowrap shrink-0"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-dark-primary" aria-hidden="true" />
          <span className="font-headline text-headline-sm text-dark-on-surface">chatbot</span>
        </a>
        <a
          href="/"
          onClick={handleHomeClick}
          className="inline-flex items-center gap-1.5 font-label text-label-lg text-dark-on-surface-variant hover:text-dark-on-surface transition-colors duration-state-change whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>홈으로 돌아가기</span>
        </a>
      </div>
    </header>
  );
};
