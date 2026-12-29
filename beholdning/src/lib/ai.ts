type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export function aiConfigured(): boolean {
  return Boolean(process.env.XAI_API_KEY?.trim());
}

export async function complete(messages: ChatMessage[]): Promise<string> {
  const key = process.env.XAI_API_KEY?.trim() ?? "";
  if (!key) throw new Error("Assistenten mangler API-nøkkel.");
  const response = await fetch("https://api.x.ai/v1/responses", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: "grok-4.7",
      store: false,
      input: messages,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Assistenten fikk ikke svar fra modellen.");
  const data = (await response.json()) as {
    output_text?: string;
    output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
  };
  if (typeof data.output_text === "string" && data.output_text.trim()) return data.output_text.trim();
  const text = (data.output ?? [])
    .flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text" && part.text)
    .map((part) => part.text)
    .join("\n")
    .trim();
  if (!text) throw new Error("Assistenten fikk et tomt svar.");
  return text;
}
