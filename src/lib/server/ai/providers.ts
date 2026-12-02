import "server-only";

/*
  The AI adapter (Strategy pattern).

  Every AI service is wrapped in a class with the SAME method, generate().
  The rest of the app only talks to the AIProvider interface, so switching
  from Gemini to Claude-through-OpenRouter is a dropdown choice, not a rewrite.
  (Like a Java interface with several implementing classes.)

  Keys come from server-only environment variables (no NEXT_PUBLIC_ prefix):
    GEMINI_API_KEY      (+ optional GEMINI_MODEL)
    OPENROUTER_API_KEY  (+ optional OPENROUTER_MODEL) — one key for Claude, GPT, Llama…
*/

export type ProviderId = "gemini" | "openrouter";

export type AiMessage = { role: "user" | "assistant"; text: string };

export type AiFile = { base64: string; mimeType: string };

export type AiRequest = {
  system: string; // instructions: how to behave, what format to answer in
  messages: AiMessage[]; // the conversation so far; the last one is the user's question
  files?: AiFile[]; // PDFs / images (Gemini only for PDFs)
  json?: boolean; // ask for a JSON answer
  sampleAnswer: string; // returned in emulator test mode when no key is set
};

export interface AIProvider {
  id: ProviderId;
  label: string;
  isConfigured(): boolean;
  generate(request: AiRequest): Promise<string>;
  /** The same answer, but piece by piece as the AI writes it (for the chat). */
  generateStream(request: AiRequest): AsyncGenerator<string>;
}

/*
  Both services stream answers as "Server-Sent Events": text lines like
    data: {...json...}
  separated by blank lines. This reads a response body and yields each
  "data:" payload. (async function* = a generator: it hands values out one at
  a time with "yield", like a Python generator.)
*/
async function* sseData(response: Response): AsyncGenerator<string> {
  if (!response.body) return;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? ""; // keep a half-received line for the next round
    for (const line of lines) {
      if (line.startsWith("data:")) yield line.slice(5).trim();
    }
  }
  if (buffer.startsWith("data:")) yield buffer.slice(5).trim();
}

/** An error whose message is safe to show the user (no keys, no internals). */
export class AiError extends Error {}

const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true";

/** Turn an HTTP error from an AI service into a message the user understands. */
async function failFromResponse(service: string, response: Response): Promise<never> {
  // Details go to the server log only; they can include the service's reason
  console.error(`${service} error`, response.status, (await response.text()).slice(0, 500));
  if (response.status === 429) throw new AiError("The AI is busy or out of quota. Try again in a minute.");
  if (response.status >= 500) throw new AiError("The AI service is overloaded right now. Try again in a minute.");
  if (response.status === 401 || response.status === 403) throw new AiError("The AI key was rejected. Check the server settings.");
  if (response.status === 404) throw new AiError("The AI model isn't available right now. Try again later (or set GEMINI_MODEL).");
  throw new AiError("The AI couldn't handle this request. Try rephrasing or a clearer file.");
}

// ---------------------------------------------------------------- Gemini
/*
  Gemini models are sometimes overloaded (503), out of free quota (429) or
  renamed (404). Instead of failing, we try the next model in a short list:
    GEMINI_MODEL (default gemini-3.5-flash-lite), then GEMINI_FALLBACK_MODELS
    (default "gemini-3.8-flash,gemini-3.5-flash", comma-separated).
  The small "lite" model goes first: on 2 Dec 2026 it read a syllabus correctly
  in about 1 second while the bigger models were overloaded.
  Each model must START answering within the time limit; once it has, a long
  answer may take as long as it needs.
*/
const RETRY_STATUSES = [404, 429, 500, 502, 503, 504];
const ATTEMPT_TIMEOUT_MS = 40_000;

function geminiModels(): string[] {
  const primary = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
  const fallbacks = (process.env.GEMINI_FALLBACK_MODELS ?? "gemini-3.8-flash,gemini-3.5-flash").split(",").map((m) => m.trim());
  return [...new Set([primary, ...fallbacks].filter(Boolean))]; // a Set drops duplicates
}

class GeminiProvider implements AIProvider {
  id = "gemini" as const;
  label = "Gemini";
  private key = process.env.GEMINI_API_KEY ?? "";
  private models = geminiModels();

  isConfigured() {
    return this.key !== "";
  }

  private body(request: AiRequest) {
    // Gemini calls the assistant "model"; files go in the LAST user message
    const contents = request.messages.map((message, index) => {
      const isLast = index === request.messages.length - 1;
      const fileParts = isLast ? (request.files ?? []).map((file) => ({ inlineData: { mimeType: file.mimeType, data: file.base64 } })) : [];
      return { role: message.role === "assistant" ? "model" : "user", parts: [...fileParts, { text: message.text }] };
    });
    return JSON.stringify({
      systemInstruction: { parts: [{ text: request.system }] },
      contents,
      generationConfig: request.json ? { responseMimeType: "application/json", temperature: 0 } : { temperature: 0.4 },
    });
  }

  /** Try each model in turn until one answers (or the error isn't worth retrying). */
  private async call(action: string, request: AiRequest): Promise<Response> {
    const body = this.body(request);
    let last: Response | null = null;
    for (const model of this.models) {
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), ATTEMPT_TIMEOUT_MS);
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:${action}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": this.key },
          body,
          cache: "no-store",
          signal: abort.signal, // give up on this model after the time limit
        });
        if (response.ok || !RETRY_STATUSES.includes(response.status)) return response;
        console.warn(`Gemini ${model} answered ${response.status}; trying the next model.`);
        last = response;
      } catch (error) {
        if (abort.signal.aborted) {
          console.warn(`Gemini ${model} took too long; trying the next model.`);
          continue;
        }
        throw error;
      } finally {
        clearTimeout(timer); // it answered (or failed): stop the clock
      }
    }
    if (last) return last; // every model failed: report the last error
    throw new AiError("The AI took too long to answer. Try again in a minute, or with a smaller file.");
  }

  async *generateStream(request: AiRequest): AsyncGenerator<string> {
    const response = await this.call("streamGenerateContent?alt=sse", request);
    if (!response.ok) await failFromResponse("Gemini", response);
    for await (const data of sseData(response)) {
      const chunk = JSON.parse(data) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = chunk.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
      if (text) yield text;
    }
  }

  async generate(request: AiRequest): Promise<string> {
    const response = await this.call("generateContent", request);
    if (!response.ok) return failFromResponse("Gemini", response);

    const data = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
    if (text.trim() === "") throw new AiError("The AI returned an empty answer. Try again.");
    return text;
  }
}

// ---------------------------------------------------------------- OpenRouter
// OpenRouter speaks the widely used "chat completions" format and forwards to
// Claude, GPT, Llama and others. Images work; PDFs are Gemini-only here.
class OpenRouterProvider implements AIProvider {
  id = "openrouter" as const;
  label = "OpenRouter";
  private key = process.env.OPENROUTER_API_KEY ?? "";
  private model = process.env.OPENROUTER_MODEL ?? "openrouter/auto";

  isConfigured() {
    return this.key !== "";
  }

  async *generateStream(request: AiRequest): AsyncGenerator<string> {
    const response = await this.call(request, true);
    if (!response.ok) await failFromResponse("OpenRouter", response);
    for await (const data of sseData(response)) {
      if (data === "[DONE]") return;
      const chunk = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] };
      const text = chunk.choices?.[0]?.delta?.content ?? "";
      if (text) yield text;
    }
  }

  async generate(request: AiRequest): Promise<string> {
    const response = await this.call(request, false);
    if (!response.ok) return failFromResponse("OpenRouter", response);
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content ?? "";
    if (text.trim() === "") throw new AiError("The AI returned an empty answer. Try again.");
    return text;
  }

  private call(request: AiRequest, stream: boolean): Promise<Response> {
    if ((request.files ?? []).some((file) => !file.mimeType.startsWith("image/"))) {
      throw new AiError("PDF reading needs Gemini. Choose Gemini, or upload a photo instead.");
    }
    const messages = [
      { role: "system", content: request.system },
      ...request.messages.map((message, index) => {
        const isLast = index === request.messages.length - 1;
        if (!isLast || !request.files?.length) return { role: message.role, content: message.text };
        // Images are sent as "data URLs" (the file written as text inside a URL)
        return {
          role: message.role,
          content: [
            ...request.files.map((file) => ({ type: "image_url", image_url: { url: `data:${file.mimeType};base64,${file.base64}` } })),
            { type: "text", text: message.text },
          ],
        };
      }),
    ];

    return fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.key}` },
      body: JSON.stringify({
        model: this.model,
        messages,
        stream,
        temperature: request.json ? 0 : 0.4,
        ...(request.json ? { response_format: { type: "json_object" } } : {}),
      }),
      cache: "no-store",
    });
  }
}

// ---------------------------------------------------------------- Sample (emulator testing)
// With the emulators and no keys, return each feature's sample answer, so the
// whole flow can be tested without spending quota.
class SampleProvider implements AIProvider {
  id = "gemini" as const; // pretends to be the default provider
  label = "Sample (test mode)";
  isConfigured() {
    return USE_EMULATORS;
  }
  async generate(request: AiRequest): Promise<string> {
    return request.sampleAnswer;
  }
  async *generateStream(request: AiRequest): AsyncGenerator<string> {
    // Hand the sample out a few words at a time, like a real stream
    const words = request.sampleAnswer.split(" ");
    for (let i = 0; i < words.length; i += 3) {
      await new Promise((resolve) => setTimeout(resolve, 40));
      yield words.slice(i, i + 3).join(" ") + (i + 3 < words.length ? " " : "");
    }
  }
}

// ---------------------------------------------------------------- registry
const realProviders: AIProvider[] = [new GeminiProvider(), new OpenRouterProvider()];

/** The providers that have a key set (or the sample one in emulator testing). */
export function availableProviders(): AIProvider[] {
  const configured = realProviders.filter((provider) => provider.isConfigured());
  if (configured.length > 0) return configured;
  const sample = new SampleProvider();
  return sample.isConfigured() ? [sample] : [];
}

/** The requested provider if available, otherwise the first available one, otherwise null. */
export function getProvider(id: unknown): AIProvider | null {
  const providers = availableProviders();
  return providers.find((provider) => provider.id === id) ?? providers[0] ?? null;
}

/** Parse a JSON answer, tolerating ```json fences some models add around it. */
export function parseJsonAnswer(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new AiError("The AI's answer wasn't in the expected format. Try again.");
  }
}
