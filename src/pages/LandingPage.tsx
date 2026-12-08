import React from 'react';
import { AppRoute, UserSession } from '../types';

interface LandingPageProps {
  session: UserSession | null;
  onNavigate: (route: AppRoute, query?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ session, onNavigate }) => {
  return (
    <main className="flex-1">
      {/* Compact Direct Entry Hero */}
      <section className="max-w-6xl mx-auto px-page-margin py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-dark-secondary-container text-dark-on-secondary-container">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                menu_book
              </span>
              <span className="font-label text-label-md">웹 기반 학습 상담 챗봇 서비스</span>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-dark-on-surface text-balance">
              학습 고민, chatbot과 해결하세요
            </h1>

            <p className="font-body text-body-lg text-dark-on-surface-variant max-w-prose text-pretty">
              학습 방법부터 개념 정리까지, 궁금한 질문을 텍스트로 입력하면 chatbot이 이해하기 쉬운 답변을 바로 안내해 드립니다.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="/chat"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('chat');
                }}
                className="catbot-uiverse-btn"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chat
                </span>
                <span className="font-label text-label-lg">상담 시작하기</span>
              </a>

              {session ? (
                <a
                  href="/account"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('account');
                  }}
                  className="catbot-uiverse-btn"
                >
                  <span className="font-label text-label-lg">계정 관리</span>
                </a>
              ) : (
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('login');
                  }}
                  className="catbot-uiverse-btn"
                >
                  <span className="font-label text-label-lg">로그인하기</span>
                </a>
              )}
            </div>
          </div>

          {/* Live-style Chatbot Preview Card */}
          <div className="lg:col-span-6">
            <article className="p-6 rounded bg-dark-surface-container-lowest border border-dark-outline-variant flex flex-col gap-5">
              <header className="flex items-center justify-between pb-4 border-b border-dark-outline-variant">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col">
                    <h2 className="font-title text-title-md text-dark-on-surface">chatbot 학습 상담</h2>
                    <span className="font-body text-body-sm text-dark-on-surface-variant">
                      지금 바로 질문할 수 있어요
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-dark-surface-container text-dark-on-surface-variant font-label text-label-sm whitespace-nowrap shrink-0">
                  대화 미리보기
                </span>
              </header>

              <div className="flex flex-col gap-4">
                {/* Sample User Question */}
                <div className="self-end max-w-md px-4 py-3 rounded bg-dark-primary text-dark-on-primary">
                  <p className="font-body text-body-md text-balance">
                    기말고사까지 2주 남았는데, 전공 과목 복습 계획을 어떻게 세우면 좋을까요?
                  </p>
                </div>

                {/* Sample Bot Answer */}
                <div className="self-start max-w-md px-4 py-3.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface flex flex-col gap-2">
                  <p className="font-body text-body-md text-pretty">
                    2주 기간은 핵심 개념 정리와 문제 풀이를 나누어 진행하기 좋습니다.
                  </p>
                  <ul className="list-disc pl-5 font-body text-body-md text-dark-on-surface-variant flex flex-col gap-1">
                    <li>1주차: 단원별 핵심 요약 노트 작성 및 취약 개념 파악</li>
                    <li>2주차: 기출문제 풀이와 오답 중심 반복 복습</li>
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-dark-outline-variant flex items-center justify-between gap-3">
                <span className="font-body text-body-sm text-dark-on-surface-variant">
                  궁금한 학습 질문을 직접 입력해 보세요.
                </span>
                <a
                  href="/chat"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('chat');
                  }}
                  className="inline-flex items-center gap-1 font-label text-label-lg text-dark-on-surface hover:text-dark-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0"
                >
                  <span>바로 질문하기</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="border-t border-dark-outline-variant bg-dark-surface-container-low py-12">
        <div className="max-w-6xl mx-auto px-page-margin flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2 className="font-title text-headline-md-mobile md:text-headline-md text-dark-on-surface">
              chatbot이 제공하는 핵심 기능
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              복잡한 절차 없이 필요한 학습 상담과 계정 관리 기능만 깔끔하게 담았습니다.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <article className="h-full p-6 rounded bg-dark-surface-container-lowest border border-dark-outline-variant flex flex-col gap-3">
              <span
                className="material-symbols-outlined text-headline-md text-dark-primary-container"
                aria-hidden="true"
              >
                bolt
              </span>
              <h3 className="font-title text-title-md text-dark-on-surface">손쉬운 상담 접근</h3>
              <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                웹 브라우저에서 별도 설치 없이 바로 학습 상담 챗봇 화면으로 이동해 상담을 시작할 수 있습니다.
              </p>
            </article>

            <article className="h-full p-6 rounded bg-dark-surface-container-lowest border border-dark-outline-variant flex flex-col gap-3">
              <span
                className="material-symbols-outlined text-headline-md text-dark-primary-container"
                aria-hidden="true"
              >
                forum
              </span>
              <h3 className="font-title text-title-md text-dark-on-surface">직관적인 질문과 답변</h3>
              <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                학습 관련 질문을 텍스트로 입력하면 전용 대화 화면에서 chatbot의 답변을 한눈에 확인할 수 있습니다.
              </p>
            </article>

            <article className="h-full p-6 rounded bg-dark-surface-container-lowest border border-dark-outline-variant flex flex-col gap-3">
              <span
                className="material-symbols-outlined text-headline-md text-dark-primary-container"
                aria-hidden="true"
              >
                manage_accounts
              </span>
              <h3 className="font-title text-title-md text-dark-on-surface">간편한 계정 관리</h3>
              <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                회원가입과 로그인을 통해 계정을 이용하고, 언제든 개인 정보 수정 및 회원 탈퇴를 진행할 수 있습니다.
              </p>
            </article>
          </div>
        </div>
      </section>
    </main>
  );
};
