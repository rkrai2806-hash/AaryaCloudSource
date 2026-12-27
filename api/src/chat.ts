import { z } from "zod";
import { HttpError } from "./http.js";

const systemMessage = `You are the Aaryacloud website assistant. Help visitors, clients and IT talent use this website.
Use only these facts about the website:
- Visitors can create a client or engineer account and sign in.
- The Client Portal has a mutual NDA, a requirements form and a project scope estimate. Signed-in clients can submit requests.
- The Talent Hub lets engineers submit a profile with skills, experience and work mode. Administrators can verify profiles; clients cannot verify profiles in the Talent Hub.
- The Command Center and administrator dashboard are for managing project requests and talent.
- Signed-out activity is a demonstration and is not saved.
- Project estimates and matching are simulations. Escrow milestones are records only; actual payments or escrow are not implemented.
- Password recovery needs an email provider configured by the site operator.
You cannot access any account, personal records, live project data or support staff. Do not claim you performed actions.
Never ask for passwords, credentials, confidential information or payment details.
If you do not know a policy, price, certification, project status or contact detail, say you do not know and suggest contacting the site operator.
Do not invent features, approval steps, or guarantees. Answer the visitor's question using only the facts above.
Give concise, helpful answers. Refuse requests for harmful or illegal instructions and redirect to website guidance.`;

const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(600),
}).strict();

export const chatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1).max(8),
}).strict().refine((value) => value.messages.at(-1)?.role === "user", {
  path: ["messages"],
  message: "The last message must be from the visitor.",
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

type ChatOptions = { systemPrompt?: string; numCtx?: number; numPredict?: number; timeoutMs?: number; temperature?: number; fetcher?: typeof fetch };

const chatResponseSchema = z.object({
  message: z.object({ content: z.string().trim().min(1).max(4000) }),
});

export async function requestChatReply(messages: ChatMessage[], baseUrl: string, model: string, options: ChatOptions = {}) {
  let response: Response;
  try {
    response = await (options.fetcher ?? fetch)(`${baseUrl.replace(/\/+$/, "")}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? 90_000),
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: options.systemPrompt ?? systemMessage }, ...messages],
        stream: false,
        options: { num_ctx: options.numCtx ?? 2048, num_predict: options.numPredict ?? 128, num_thread: 1, temperature: options.temperature ?? 0.3 },
      }),
    });
  } catch (error) {
    console.error("AI assistant request failed:", error instanceof Error ? error.name : "unknown error");
    throw new HttpError(503, "The assistant is unavailable. Please try again later.", "CHAT_UNAVAILABLE");
  }

  if (!response.ok) {
    console.error("AI assistant service returned status", response.status);
    throw new HttpError(503, "The assistant is unavailable. Please try again later.", "CHAT_UNAVAILABLE");
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    console.error("AI assistant returned invalid JSON");
    throw new HttpError(503, "The assistant returned an invalid response.", "CHAT_INVALID_RESPONSE");
  }
  const parsed = chatResponseSchema.safeParse(body);
  if (!parsed.success) {
    console.error("AI assistant returned an invalid response format");
    throw new HttpError(503, "The assistant returned an invalid response.", "CHAT_INVALID_RESPONSE");
  }
  return parsed.data.message.content;
}
