import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || '애플리케이션 처리 중 오류가 발생했습니다.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-dark-surface text-dark-on-surface px-page-margin">
          <article className="max-w-md w-full p-8 rounded bg-dark-surface-container-lowest border border-dark-outline-variant flex flex-col gap-4">
            <h1 className="font-title text-headline-sm text-dark-error">
              문제가 발생했습니다
            </h1>
            <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
              요청을 처리하는 중 예기치 않은 오류가 발생했습니다. 페이지를 새로고침해 다시 시도해 주세요.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="catbot-uiverse-btn catbot-uiverse-btn--sm self-end"
            >
              <span>새로고침</span>
            </button>
          </article>
        </div>
      );
    }

    return this.props.children;
  }
}
