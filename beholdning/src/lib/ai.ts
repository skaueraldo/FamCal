type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export function aiConfigured(): boolean {
  return Boolean(process.env.XAI_API_KEY?.trim());
}

function textFrom(data: {
  output_text?: string;
  output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string; annotations?: Array<{ url?: string }> }> }>;
}): string {
  if (typeof data.output_text === "string" && data.output_text.trim()) return data.output_text.trim();
  return (data.output ?? [])
    .flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text" && part.text)
    .map((part) => part.text)
    .join("\n")
    .trim();
}

function citationsFrom(data: unknown): string[] {
  const found = new Set<string>();
  const walk = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    const row = value as Record<string, unknown>;
    if (typeof row.url === "string" && /^https?:\/\//.test(row.url)) found.add(row.url);
    Object.values(row).forEach(walk);
  };
  walk(data);
  return [...found].slice(0, 6);
}

async function request(key: string, body: Record<string, unknown>) {
  const response = await fetch("https://api.x.ai/v1/responses", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Assistenten fikk ikke svar fra modellen.");
  return response.json();
}

export async function complete(messages: ChatMessage[], options?: { search?: boolean }): Promise<string> {
  const key = process.env.XAI_API_KEY?.trim() ?? "";
  if (!key) throw new Error("Assistenten mangler API-nøkkel.");
  const base = { model: "grok-4.7", store: false, input: messages };
  let data: unknown;
  try {
    data = await request(key, options?.search ? { ...base, tools: [{ type: "web_search" }] } : base);
  } catch (error) {
    if (!options?.search) throw error;
    data = await request(key, base);
  }
  const text = textFrom(data as Parameters<typeof textFrom>[0]);
  if (!text) throw new Error("Assistenten fikk et tomt svar.");
  if (!options?.search || /https?:\/\//.test(text)) return text;
  const links = citationsFrom(data);
  if (!links.length) return text;
  return `${text}\n\n${links.map((url) => url).join("\n")}`;
}
