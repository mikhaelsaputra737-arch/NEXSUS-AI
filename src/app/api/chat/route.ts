import { NextRequest } from "next/server";
import { SYSTEM_PROMPT } from "@/lib/ai-persona";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ClientMessage = {
  role: "user" | "assistant";
  content: string;
};

type SearchResult = {
  title: string;
  url: string;
  snippet: string;
  host: string;
};

export async function POST(req: NextRequest) {
  let body: { messages?: ClientMessage[]; searchResults?: SearchResult[] };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "GEMINI_API_KEY belum diatur di server." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const userMessages = Array.isArray(body.messages) ? body.messages : [];
  if (userMessages.length === 0) {
    return new Response(
      JSON.stringify({ error: "Messages array is required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const trimmed = userMessages.slice(-20);

  const searchResults = Array.isArray(body.searchResults)
    ? body.searchResults
    : [];
  let augmented = trimmed;
  if (searchResults.length > 0 && augmented.length > 0) {
    const lastIdx = augmented.length - 1;
    const last = augmented[lastIdx];
    if (last.role === "user") {
      const contextBlock =
        "\n\n---\nKONTEKS HASIL PENCARIAN WEB:\n" +
        searchResults
          .map((r, i) => `[${i + 1}] ${r.title}\nURL: ${r.url}\n${r.snippet}`)
          .join("\n\n");
      augmented = augmented.slice();
      augmented[lastIdx] = { ...last, content: last.content + contextBlock };
    }
  }

  // Format pesan sesuai standar Google Gemini API
  const geminiContents = augmented.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  try {
    const response = await fetch(
      `https://googleapis.com{apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents: geminiContents,
        }),
      }
    );

    if (!response.ok || !response.body) {
      const errText = await response.text();
      console.error("Gemini API Error:", errText);
      return new Response(
        JSON.stringify({ error: "Gagal terhubung ke Google Gemini API" }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const reader = response.body.getReader();

    const output = new ReadableStream<Uint8Array>({
      async start(controller) {
        let buffer = "";
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const line of lines) {
              const trimmedLine = line.trim();
              if (!trimmedLine.startsWith("data:")) continue;
              const jsonStr = trimmedLine.slice(5).trim();
              if (!jsonStr) continue;
              try {
                const parsed = JSON.parse(jsonStr);
                const text =
                  parsed?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
                if (text) {
                  controller.enqueue(encoder.encode(text));
                }
              } catch {
                // Abaikan potongan JSON yang belum utuh
              }
            }
          }
        } catch (err) {
          console.error("Streaming error:", err);
        } finally {
          controller.close();
          reader.releaseLock();
        }
      },
    });

    return new Response(output, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("Fetch error:", err);
    return new Response(
      JSON.stringify({ error: "Terjadi kesalahan pada server AI" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
