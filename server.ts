import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface IncomingMessage {
  sender: 'user' | 'bot';
  text: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const { messages, userName } = req.body as {
        messages?: IncomingMessage[];
        userName?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: '질문 내용을 입력해 주세요.' });
        return;
      }

      const lastMessage = messages[messages.length - 1];
      if (!lastMessage || typeof lastMessage.text !== 'string' || !lastMessage.text.trim()) {
        res.status(400).json({ error: '유효한 질문 텍스트가 필요합니다.' });
        return;
      }

      const ai = createAiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY가 설정되어 있지 않습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.',
        });
        return;
      }

      const contents = messages
        .filter((m) => typeof m.text === 'string' && m.text.trim().length > 0)
        .slice(-16)
        .map((m) => ({
          role: m.sender === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        }));

      const learnerGreeting = userName ? `현재 상담 중인 학습자 이름은 "${userName}"입니다.` : '';

      const systemInstruction = [
        '당신은 "chatbot"이라는 웹 기반 학습 상담 챗봇 서비스의 친절하고 명쾌한 학습 멘토입니다.',
        learnerGreeting,
        '사용자의 학습 고민, 시험 대비 계획, 전공/교양 개념 정리, 복습 루틴, 집중력 관리 질문에 대해 이해하기 쉽고 실용적으로 답변해 주세요.',
        '답변은 한국어로 작성하며, 지나치게 길지 않게 핵심 요약과 단계별 목록(1단계, 2단계 등)을 적절히 활용해 한눈에 보기 쉽게 정리해 주세요.',
        '마크다운 특수기호(###, ``` 등)를 과도하게 사용하지 말고 깔끔한 텍스트와 번호/글머리 목록으로 작성하며, 답변 마지막에는 이어서 연습하거나 구체화할 수 있는 짧은 후속 제안을 덧붙여 주세요.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: '챗봇 응답을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
        return;
      }

      res.json({ reply: replyText });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const rawMessage = errorObj?.message || '알 수 없는 오류가 발생했습니다.';

      if (status === 400 || rawMessage.includes('API_KEY_INVALID')) {
        res.status(400).json({
          error: 'API 키가 올바르지 않습니다. Settings > Secrets 패널에서 GEMINI_API_KEY를 확인해 주세요.',
        });
        return;
      }
      if (status === 403 || rawMessage.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'Gemini API 접근 권한이 없습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.',
        });
        return;
      }
      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: '요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.',
        });
        return;
      }

      res.status(500).json({
        error: `상담 답변 생성 중 오류가 발생했습니다: ${rawMessage}`,
      });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: '요청한 API 경로를 찾을 수 없습니다.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
