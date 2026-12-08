import React, { useEffect, useRef, useState } from 'react';
import {
  clearUserChatMessages,
  loadUserMessages,
  saveUserChatMessage,
} from '../services/firestoreService';
import { ChatMessage, UserSession } from '../types';
import {
  clearSavedMessages,
  getSavedMessages,
  getTimeLabel,
  saveMessages,
} from '../utils/authStorage';

interface ChatbotPageProps {
  session: UserSession | null;
  initialQuery?: string;
  onClearInitialQuery?: () => void;
}

const DEFAULT_MESSAGES: ChatMessage[] = [
  {
    id: 'default-1',
    sender: 'bot',
    time: '오전 10:15',
    text: '안녕하세요! 학습 상담 챗봇 chatbot입니다. 오늘 어떤 공부 고민이나 질문이 있으신가요?',
  },
  {
    id: 'default-2',
    sender: 'user',
    time: '오전 10:16',
    text: '미적분학에서 합성함수 미분(연쇄법칙) 순서를 자꾸 헷갈리는데, 쉽게 기억하고 적용하는 방법이 있을까요?',
  },
  {
    id: 'default-3',
    sender: 'bot',
    time: '오전 10:16',
    isDefaultRichWelcome: true,
    text: '연쇄법칙은 “바깥 함수부터 먼저 미분하고, 속 함수를 그대로 둔 뒤, 마지막에 속 함수의 미분을 곱한다”는 순서로 기억하면 훨씬 덜 헷갈립니다.\n1. 1단계 (겉 미분): 괄호 안의 식을 하나의 덩어리(u)로 보고 바깥 함수를 미분합니다.\n2. 2단계 (속 유지): 미분한 식 안에 원래의 속 함수를 그대로 넣어 둡니다.\n3. 3단계 (속 미분 곱하기): 마지막으로 속 함수만 따로 미분한 값을 뒤에 곱해 줍니다.\n연습 문제로 예시 풀이를 함께 확인해 볼까요?',
  },
];

const SUGGESTED_PROMPTS = [
  '예시 문제로 연쇄법칙 연습하기',
  '전공 서적 효율적으로 요약하는 법',
  '집중력이 떨어질 때 복습 루틴 추천',
];

function renderFormattedInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-dark-on-surface">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <span
          key={idx}
          className="font-mono text-mono-sm px-1 py-0.5 rounded bg-dark-surface-container"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

async function parseChatApiResponse(
  response: Response
): Promise<{ reply?: string; error?: string }> {
  const rawText = await response.text();
  try {
    return JSON.parse(rawText) as { reply?: string; error?: string };
  } catch {
    const trimmed = rawText.trim().toLowerCase();
    if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')) {
      throw new Error(
        `백엔드 상담 API(/api/chat)에 연결할 수 없어 HTML 응답을 받았습니다 (HTTP ${response.status}). 잠시 후 다시 시도하거나 개발 서버 상태를 확인해 주세요.`
      );
    }
    throw new Error(
      `서버 응답 형식이 올바르지 않습니다 (HTTP ${response.status}). 잠시 후 다시 시도해 주세요.`
    );
  }
}

export const ChatbotPage: React.FC<ChatbotPageProps> = ({
  session,
  initialQuery,
  onClearInitialQuery,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = getSavedMessages();
    return saved || DEFAULT_MESSAGES;
  });
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const processedInitialQueryRef = useRef<string | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;

  const canSyncFirestore = Boolean(session?.uid && session?.emailVerified);

  useEffect(() => {
    let cancelled = false;
    if (!canSyncFirestore || !session?.uid) return;

    loadUserMessages(session.uid)
      .then((cloudMessages) => {
        if (cancelled) return;
        if (cloudMessages.length > 0) {
          setMessages(cloudMessages);
        }
      })
      .catch(() => {
        // Fallback silently to existing state if read fails
      });

    return () => {
      cancelled = true;
    };
  }, [canSyncFirestore, session?.uid]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading]);

  const sendQuestion = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isLoading) return;

    setErrorMessage(null);
    const nowMs = Date.now();
    const userMsg: ChatMessage = {
      id: `msg-${nowMs}-user`,
      sender: 'user',
      time: getTimeLabel(),
      text,
    };

    const updatedMessages = [...messagesRef.current, userMsg];
    setMessages(updatedMessages);
    if (!canSyncFirestore) {
      saveMessages(updatedMessages);
    } else if (session?.uid) {
      void saveUserChatMessage(session.uid, userMsg, nowMs).catch(() => {});
    }

    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
          userName: session?.name,
        }),
      });

      const data = await parseChatApiResponse(response);

      if (!response.ok || !data.reply) {
        throw new Error(data.error || '상담 답변을 가져오는 중 문제가 발생했습니다.');
      }

      const botMs = Date.now();
      const botMsg: ChatMessage = {
        id: `msg-${botMs}-bot`,
        sender: 'bot',
        time: getTimeLabel(),
        text: data.reply,
      };

      const nextMessages = [...updatedMessages, botMsg];
      setMessages(nextMessages);
      if (!canSyncFirestore) {
        saveMessages(nextMessages);
      } else if (session?.uid) {
        void saveUserChatMessage(session.uid, botMsg, botMs).catch(() => {});
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : '서버와 통신하는 중 오류가 발생했습니다.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (
      initialQuery &&
      initialQuery.trim() &&
      processedInitialQueryRef.current !== initialQuery
    ) {
      processedInitialQueryRef.current = initialQuery;
      void sendQuestion(initialQuery);
      onClearInitialQuery?.();
    }
  }, [initialQuery]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(inputValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion(inputValue);
    }
  };

  const handleNewChat = async () => {
    if (isLoading) return;
    setErrorMessage(null);
    clearSavedMessages();

    const nowMs = Date.now();
    const freshMsg: ChatMessage = {
      id: `msg-${nowMs}-welcome`,
      sender: 'bot',
      time: getTimeLabel(),
      text: '새로운 학습 상담을 시작합니다. 궁금한 학습 주제나 질문을 입력해 주세요.',
    };

    setMessages([freshMsg]);

    if (canSyncFirestore && session?.uid) {
      try {
        await clearUserChatMessages(session.uid);
        await saveUserChatMessage(session.uid, freshMsg, nowMs);
      } catch {
        // Keep local reset state
      }
    } else {
      saveMessages([freshMsg]);
    }
  };

  const handleRetryLast = () => {
    const lastUser = [...messages].reverse().find((m) => m.sender === 'user');
    if (!lastUser || isLoading) return;
    setErrorMessage(null);
    setIsLoading(true);
    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: messages.map((m) => ({
          sender: m.sender,
          text: m.text,
        })),
        userName: session?.name,
      }),
    })
      .then(async (res) => {
        const data = await parseChatApiResponse(res);
        if (!res.ok || !data.reply) {
          throw new Error(data.error || '상담 답변을 가져오는 중 문제가 발생했습니다.');
        }
        const botMs = Date.now();
        const botMsg: ChatMessage = {
          id: `msg-${botMs}-bot`,
          sender: 'bot',
          time: getTimeLabel(),
          text: data.reply,
        };
        const nextMessages = [...messages, botMsg];
        setMessages(nextMessages);
        if (!canSyncFirestore) {
          saveMessages(nextMessages);
        } else if (session?.uid) {
          void saveUserChatMessage(session.uid, botMsg, botMs).catch(() => {});
        }
      })
      .catch((err: unknown) => {
        const msg =
          err instanceof Error ? err.message : '서버와 통신하는 중 오류가 발생했습니다.';
        setErrorMessage(msg);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-page-margin py-8 flex flex-col gap-6">
      {/* Chat Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-dark-outline-variant">
        <div className="flex items-center gap-3">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <h1 className="font-title text-headline-md-mobile md:text-headline-md text-dark-on-surface">
                학습 상담 챗봇
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-dark-secondary-container text-dark-on-secondary-container font-label text-label-sm whitespace-nowrap shrink-0">
                상담 가능
              </span>
            </div>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              학습 계획, 개념 이해, 시험 대비 등 궁금한 점을 텍스트로 질문해 보세요.
            </p>
          </div>
        </div>

        <button
          id="new-chat-btn"
          type="button"
          onClick={() => void handleNewChat()}
          disabled={isLoading}
          className="catbot-uiverse-btn catbot-uiverse-btn--sm"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            refresh
          </span>
          <span className="font-label text-label-lg">새 대화 시작</span>
        </button>
      </div>

      {/* Conversation Thread */}
      <section
        aria-label="상담 대화 내역"
        id="chat-messages"
        className="flex-1 rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-6 flex flex-col gap-5 min-h-[420px] max-h-[600px] overflow-y-auto"
      >
        {messages.map((msg) => {
          if (msg.sender === 'user') {
            return (
              <div key={msg.id} className="flex flex-col items-end gap-1.5 self-end max-w-xl">
                <span className="font-label text-label-md text-dark-on-surface-variant">
                  나 · {msg.time}
                </span>
                <div className="px-4 py-3 rounded bg-dark-primary text-dark-on-primary">
                  <p className="font-body text-body-md text-pretty whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            );
          }

          if (msg.isDefaultRichWelcome) {
            return (
              <div key={msg.id} className="flex flex-col gap-1.5 max-w-2xl">
                <span className="font-label text-label-md text-dark-on-surface-variant">
                  chatbot · {msg.time}
                </span>
                <div className="px-4 py-3.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface flex flex-col gap-2.5">
                  <p className="font-body text-body-md text-pretty">
                    연쇄법칙은{' '}
                    <strong>
                      “바깥 함수부터 먼저 미분하고, 속 함수를 그대로 둔 뒤, 마지막에 속 함수의 미분을 곱한다”
                    </strong>
                    는 순서로 기억하면 훨씬 덜 헷갈립니다.
                  </p>
                  <ol className="list-decimal pl-5 font-body text-body-md text-dark-on-surface flex flex-col gap-1">
                    <li>
                      <strong>1단계 (겉 미분):</strong> 괄호 안의 식을 하나의 덩어리(
                      <span className="font-mono text-mono-sm">u</span>)로 보고 바깥 함수를 미분합니다.
                    </li>
                    <li>
                      <strong>2단계 (속 유지):</strong> 미분한 식 안에 원래의 속 함수를 그대로 넣어 둡니다.
                    </li>
                    <li>
                      <strong>3단계 (속 미분 곱하기):</strong> 마지막으로 속 함수만 따로 미분한 값을 뒤에 곱해 줍니다.
                    </li>
                  </ol>
                  <p className="font-body text-body-sm text-dark-on-surface-variant pt-1 border-t border-dark-outline-variant">
                    연습 문제로 예시 풀이를 함께 확인해 볼까요?
                  </p>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex flex-col gap-1.5 max-w-2xl">
              <span className="font-label text-label-md text-dark-on-surface-variant">
                chatbot · {msg.time}
              </span>
              <div className="px-4 py-3 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface">
                <p className="font-body text-body-md text-pretty whitespace-pre-line">
                  {renderFormattedInline(msg.text)}
                </p>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-dark-on-surface-variant font-body text-body-sm px-2">
            <span>chatbot이 답변을 작성하고 있습니다...</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="px-4 py-3 rounded bg-dark-error-container text-dark-on-error-container flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                error
              </span>
              <span className="font-body text-body-sm">{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={handleRetryLast}
              className="font-label text-label-md underline hover:opacity-80 cursor-pointer whitespace-nowrap"
            >
              다시 시도
            </button>
          </div>
        )}

        <div ref={threadEndRef} />
      </section>

      {/* Suggested Starter Questions */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-label text-label-md text-dark-on-surface-variant mr-1">추천 질문:</span>
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isLoading}
            onClick={() => void sendQuestion(prompt)}
            className="prompt-chip catbot-uiverse-btn catbot-uiverse-btn--sm"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Text Question Input Form */}
      <form
        id="chat-form"
        onSubmit={handleFormSubmit}
        className="rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-4 flex flex-col gap-3"
      >
        <label htmlFor="question-input" className="sr-only">
          학습 질문 입력
        </label>
        <textarea
          id="question-input"
          rows={2}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          placeholder="학습과 관련된 질문을 입력해 주세요... (Enter로 전송, Shift+Enter로 줄바꿈)"
          className="w-full resize-none border-0 bg-transparent p-0 font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:ring-0"
        />
        <div className="flex items-center justify-between pt-2 border-t border-dark-outline-variant gap-3">
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            텍스트 입력을 통해 학습 상담을 진행합니다.
          </span>
          <button
            type="submit"
            disabled={isLoading || !inputValue.trim()}
            className="catbot-uiverse-btn"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              send
            </span>
            <span className="font-label text-label-lg">질문 보내기</span>
          </button>
        </div>
      </form>
    </main>
  );
};
