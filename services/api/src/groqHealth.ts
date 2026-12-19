type GroqCheck = { status: 'ok' | 'not_configured' | 'invalid_key' | 'model_unavailable' | 'rate_limited' | 'unreachable'; model: string };
let cached: { expires: number; result: GroqCheck } | undefined;
let inFlight: Promise<GroqCheck> | undefined;

export async function checkGroq(): Promise<GroqCheck> {
  if (cached && Date.now() < cached.expires) return cached.result;
  if (inFlight) return inFlight;
  const model = process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';
  const key = process.env.GROQ_API_KEY || process.env.GROQAI_API_KEY;
  inFlight = (async (): Promise<GroqCheck> => {
    if (!key) return { status: 'not_configured', model };
    try {
      const response = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: 'Bearer ' + key },
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 401 || response.status === 403) return { status: 'invalid_key', model };
      if (response.status === 429) return { status: 'rate_limited', model };
      if (!response.ok) return { status: 'unreachable', model };
      const body = await response.json() as { data?: { id: string; active?: boolean }[] };
      if (!Array.isArray(body.data)) return { status: 'unreachable', model };
      return { status: body.data.some(m => m.id === model && m.active !== false) ? 'ok' : 'model_unavailable', model };
    } catch { return { status: 'unreachable', model }; }
  })();
  try {
    const result = await inFlight;
    cached = { result, expires: Date.now() + 60000 };
    return result;
  } finally { inFlight = undefined; }
}
