import "server-only";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

type GeminiResponse = {
  candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
};

/** Calls Gemini and returns JSON shaped like the schema. The key lives only on the server. */
export async function askJson<T>(system: string, user: string, schema: Record<string, unknown>, maxTokens = 4000): Promise<{ data?: T; error?: string }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { error: "AI is not set up yet. Add GEMINI_API_KEY in Vercel and redeploy." };
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: `${user}\n\nReply with JSON only, in exactly this shape (JSON Schema):\n${JSON.stringify(schema)}` }] }],
        generationConfig: { responseMimeType: "application/json", maxOutputTokens: maxTokens, temperature: 0.8 },
      }),
      signal: AbortSignal.timeout(50_000),
    });
    const body = (await res.json().catch(() => ({}))) as GeminiResponse;
    if (!res.ok) {
      if (res.status === 429) return { error: "The AI limit was reached. Try again in a minute." };
      if (res.status === 400 || res.status === 403) {
        const msg = body.error?.message ?? "";
        if (/api key|API_KEY/i.test(msg)) return { error: "The AI key is not valid. Check GEMINI_API_KEY in Vercel." };
        return { error: "The AI request was not accepted. Check the key and model name." };
      }
      return { error: `AI error (${res.status}). Try again.` };
    }
    if (body.promptFeedback?.blockReason) return { error: "The AI could not help with this request. Try rewording it." };
    const cand = body.candidates?.[0];
    if (cand?.finishReason === "SAFETY") return { error: "The AI could not help with this request. Try rewording it." };
    if (cand?.finishReason === "MAX_TOKENS") return { error: "The answer was cut off. Try a shorter request." };
    const text = cand?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    if (!text) return { error: "The AI returned no answer. Try again." };
    return { data: JSON.parse(text) as T };
  } catch (e) {
    if (e instanceof Error && e.name === "TimeoutError") return { error: "The AI took too long. Try again." };
    return { error: "Something went wrong with the AI. Try again." };
  }
}
