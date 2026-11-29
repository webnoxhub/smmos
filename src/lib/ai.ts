import "server-only";
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-5-5";

/** Calls Claude and returns JSON that matches the schema. The API key lives only on the server. */
export async function askJson<T>(system: string, user: string, schema: Record<string, unknown>, maxTokens = 4000): Promise<{ data?: T; error?: string }> {
  if (!process.env.ANTHROPIC_API_KEY) return { error: "AI is not set up yet. Add ANTHROPIC_API_KEY in Vercel and redeploy." };
  const client = new Anthropic();
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      messages: [{ role: "user", content: user }],
      output_config: { effort: "low", format: { type: "json_schema", schema } },
    });
    if (res.stop_reason === "refusal") return { error: "The AI could not help with this request. Try rewording it." };
    if (res.stop_reason === "max_tokens") return { error: "The answer was cut off. Try a shorter request." };
    const text = res.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return { error: "The AI returned no answer. Try again." };
    return { data: JSON.parse(text.text) as T };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { error: "The AI key is not valid. Check ANTHROPIC_API_KEY in Vercel." };
    if (e instanceof Anthropic.RateLimitError) return { error: "The AI is busy right now. Try again in a minute." };
    if (e instanceof Anthropic.APIError) return { error: `AI error (${e.status}). Try again.` };
    return { error: "Something went wrong with the AI. Try again." };
  }
}
