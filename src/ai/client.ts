// The one call this app makes to an AI provider: OpenAI-compatible Chat
// Completions. Gemini's free tier, the harness's fake or any other compatible
// provider is a matter of three settings, not code.
import { AppError } from '../utils/appError';

export interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

// For a caller the usual model and time limit don't suit.
interface CallOptions {
  model?: string;
  // How long the model thinks first; left out, the model's own default.
  reasoning_effort?: 'low' | 'medium' | 'high';
  answer_within_ms?: number;
}

interface AiSettings {
  baseUrl: string;
  model: string;
  apiKey: string;
}

// The learner sees this message as is (SPEC.md). The others are for whoever
// reads the network tab: the frontend shows its own text for them.
const QUOTA_USED_UP = 'Hết lượt AI miễn phí, bạn thử lại sau nhé.';

// Ample for one short answer. Without a limit of our own, a provider that
// never answers holds the learner's request for Node's default 300 s.
const ANSWER_WITHIN_MS = 30_000;

const aiSettings = (): AiSettings => {
  const { AI_BASE_URL, AI_MODEL, AI_API_KEY } = process.env;
  if (!AI_BASE_URL || !AI_MODEL || !AI_API_KEY) {
    throw new AppError(
      'AI_BASE_URL, AI_MODEL and AI_API_KEY must all be set.',
      503
    );
  }
  return { baseUrl: AI_BASE_URL, model: AI_MODEL, apiKey: AI_API_KEY };
};

// The cache key needs the model alone, so cached answers are still served
// while the other two settings are missing.
const aiModel = (): string => {
  const { AI_MODEL } = process.env;
  if (!AI_MODEL) {
    throw new AppError('AI_MODEL must be set.', 503);
  }
  return AI_MODEL;
};

// Resolves to the assistant message's content; the caller parses it. One
// attempt only: nothing retries, least of all after a 429 (SPEC.md).
const chatCompletion = async (
  messages: ChatMessage[],
  schemaName: string,
  schema: object,
  { model, reasoning_effort, answer_within_ms }: CallOptions = {}
): Promise<string> => {
  const { baseUrl, model: usualModel, apiKey } = aiSettings();
  const url = `${baseUrl.replace(/\/?$/, '/')}chat/completions`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model ?? usualModel,
      // JSON leaves it out when it is undefined.
      reasoning_effort,
      messages,
      response_format: {
        type: 'json_schema',
        json_schema: { name: schemaName, schema },
      },
    }),
    signal: AbortSignal.timeout(answer_within_ms ?? ANSWER_WITHIN_MS),
  }).catch(() => {
    throw new AppError('The AI provider did not answer.', 502);
  });
  if (response.status === 429) {
    throw new AppError(QUOTA_USED_UP, 429);
  }
  if (!response.ok) {
    throw new AppError(`The AI provider answered ${response.status}.`, 502);
  }
  const body = await response.json().catch(() => undefined);
  const content = body?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') {
    throw new AppError('The AI provider answered without a message.', 502);
  }
  return content;
};

export { QUOTA_USED_UP, aiModel, chatCompletion };
