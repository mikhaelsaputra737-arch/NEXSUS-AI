import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { NEXUS_TIMEOUTS, deadlineSignal } from "@/lib/nexus/resilience";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchKind = "web" | "scholar";
type AcademicRecord = { title: string; authors: string[]; year?: number; doi?: string; url?: string; journal?: string; publisher?: string; type?: string; citationCount?: number; snippet: string };
function safeText(value: unknown, max = 500): string { return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : ""; }

async function fetchCrossref(query: string, rows: number, signal: AbortSignal): Promise<AcademicRecord[]> {
  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query.bibliographic", query); url.searchParams.set("rows", String(rows));
  url.searchParams.set("select", "DOI,title,author,published-print,published-online,container-title,publisher,type,is-referenced-by-count,URL");
  const response = await fetch(url, { headers: { "User-Agent": "NEXSUS-AI/3.1" }, cache: "no-store", signal });
  if (!response.ok) throw new Error(`Crossref HTTP ${response.status}`);
  const payload = await response.json();
  return (Array.isArray(payload?.message?.items) ? payload.message.items : []).map((item: any) => {
    const date = item["published-print"]?.["date-parts"]?.[0] || item["published-online"]?.["date-parts"]?.[0];
    return {
      title: safeText(Array.isArray(item.title) ? item.title[0] : item.title, 300),
      authors: Array.isArray(item.author) ? item.author.map((a: any) => [a.family, a.given].filter(Boolean).join(", ").trim()).filter(Boolean) : [],
      year: Array.isArray(date) && typeof date[0] === "number" ? date[0] : undefined,
      doi: safeText(item.DOI, 200) || undefined, url: safeText(item.URL, 500) || (item.DOI ? `https://doi.org/${item.DOI}` : undefined),
      journal: safeText(Array.isArray(item["container-title"]) ? item["container-title"][0] : item["container-title"], 200) || undefined,
      publisher: safeText(item.publisher, 200) || undefined, type: safeText(item.type, 100) || undefined,
      citationCount: typeof item["is-referenced-by-count"] === "number" ? item["is-referenced-by-count"] : undefined,
      snippet: [Array.isArray(item["container-title"]) ? item["container-title"][0] : "", typeof date?.[0] === "number" ? String(date[0]) : "", item.type || ""].filter(Boolean).join(" · "),
    };
  });
}

async function fetchOpenAlex(query: string, rows: number, signal: AbortSignal): Promise<AcademicRecord[]> {
  const url = new URL("https://api.openalex.org/works"); url.searchParams.set("search", query); url.searchParams.set("per-page", String(rows));
  url.searchParams.set("select", "title,authorships,publication_year,doi,primary_location,cited_by_count,type");
  const response = await fetch(url, { headers: { "User-Agent": "NEXSUS-AI/3.1" }, cache: "no-store", signal });
  if (!response.ok) throw new Error(`OpenAlex HTTP ${response.status}`);
  const payload = await response.json();
  return (Array.isArray(payload?.results) ? payload.results : []).map((item: any) => {
    const source = item.primary_location?.source?.display_name; const doiUrl = safeText(item.doi, 500);
    return { title: safeText(item.title, 300), authors: Array.isArray(item.authorships) ? item.authorships.map((a: any) => safeText(a.author?.display_name, 200)).filter(Boolean) : [],
      year: typeof item.publication_year === "number" ? item.publication_year : undefined, doi: doiUrl ? doiUrl.replace(/^https?:\/\/doi\.org\//i, "") : undefined,
      url: doiUrl || undefined, journal: safeText(source, 200) || undefined, type: safeText(item.type, 100) || undefined,
      citationCount: typeof item.cited_by_count === "number" ? item.cited_by_count : undefined, snippet: [source, item.publication_year ? String(item.publication_year) : ""].filter(Boolean).join(" · ") };
  });
}

async function searchWeb(query: string, num: number, signal: AbortSignal) {
  const operation = (async () => {
    const { default: ZAI } = await import("z-ai-web-dev-sdk"); const zai = await ZAI.create();
    const result = await (zai as any).functions.invoke("web_search", { query, num });
    if (!Array.isArray(result)) throw new Error("Live-search provider returned an invalid response.");
    return result.map((r: any) => ({ title: safeText(r.name || r.title, 300), url: safeText(r.url, 500), snippet: safeText(r.snippet, 800), host: safeText(r.host_name, 200), date: safeText(r.date, 100) })).filter((r: any) => r.title && r.url);
  })();
  const timeout = new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason || new Error("timeout")), { once: true }));
  return Promise.race([operation, timeout]);
}

export async function POST(req: NextRequest) {
  const started = Date.now();
  let body: { query?: string; num?: number; kind?: SearchKind; doi?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }); }
  const query = safeText(body.query, 500); const doi = safeText(body.doi, 300);
  const num = typeof body.num === "number" && body.num > 0 && body.num <= 10 ? Math.floor(body.num) : 5;
  if (!query && !doi) return NextResponse.json({ error: "Query atau DOI diperlukan" }, { status: 400 });

  const signal = deadlineSignal(NEXUS_TIMEOUTS.research(), req.signal);
  if (doi) {
    const doiValue = doi.replace(/^https?:\/\/doi\.org\//i, "");
    if (!/^10\.\d{4,9}\/\S+$/i.test(doiValue)) return NextResponse.json({ success: false, verified: false, error: "Format DOI tidak valid." }, { status: 400 });
    try {
      const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doiValue)}`, { headers: { "User-Agent": "NEXSUS-AI/3.1" }, cache: "no-store", signal });
      if (!response.ok) throw new Error(`Crossref HTTP ${response.status}`);
      const item = (await response.json())?.message; const date = item?.["published-print"]?.["date-parts"]?.[0] || item?.["published-online"]?.["date-parts"]?.[0];
      const record = { title: safeText(Array.isArray(item?.title) ? item.title[0] : item?.title, 300), authors: Array.isArray(item?.author) ? item.author.map((a: any) => [a.family, a.given].filter(Boolean).join(", ")) : [], year: date?.[0], doi: safeText(item?.DOI, 200), url: safeText(item?.URL, 500) || `https://doi.org/${doiValue}`, journal: safeText(Array.isArray(item?.["container-title"]) ? item["container-title"][0] : item?.["container-title"], 200), publisher: safeText(item?.publisher, 200), type: safeText(item?.type, 100), citationCount: item?.["is-referenced-by-count"], snippet: "" };
      console.info(JSON.stringify({ event: "nexus.research.doi", durationMs: Date.now() - started, success: true }));
      return NextResponse.json({ success: true, kind: "doi", verified: true, query: doiValue, record }, { headers: { "Cache-Control": "no-store" } });
    } catch (error: any) {
      const status = signal.aborted ? 504 : 502; console.error(JSON.stringify({ event: "nexus.research.doi_error", durationMs: Date.now() - started, status }));
      return NextResponse.json({ success: false, verified: false, error: status === 504 ? "DOI lookup melampaui batas waktu." : `Verifikasi DOI gagal: ${error?.message || "provider tidak tersedia"}` }, { status });
    }
  }

  if (body.kind === "scholar") {
    const [crossref, openalex] = await Promise.allSettled([
      fetchCrossref(query, num, signal), fetchOpenAlex(query, num, signal),
    ]);
    const errors = [crossref, openalex].filter((r): r is PromiseRejectedResult => r.status === "rejected").map((r) => String(r.reason?.message || "provider error"));
    let records = crossref.status === "fulfilled" ? crossref.value : [];
    if (openalex.status === "fulfilled") {
      const keys = new Set(records.map((r) => `${r.doi || ""}|${r.title.toLowerCase()}`));
      for (const record of openalex.value) if (!keys.has(`${record.doi || ""}|${record.title.toLowerCase()}`)) records.push(record);
    }
    records = records.slice(0, num);
    const success = records.length > 0;
    console.info(JSON.stringify({ event: "nexus.research.scholar", durationMs: Date.now() - started, success, records: records.length, providersFailed: errors.length }));
    return NextResponse.json({ success, kind: "scholar", query, records, verification: { providers: ["Crossref", "OpenAlex"], errors, noReferencesInvented: true } }, { status: success ? 200 : signal.aborted ? 504 : 502, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const results = await searchWeb(query, num, signal);
    console.info(JSON.stringify({ event: "nexus.research.web", durationMs: Date.now() - started, success: true, results: results.length }));
    return NextResponse.json({ success: true, kind: "web", query, results, verification: { liveProviderResult: true, noReferencesInvented: true } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    const status = signal.aborted ? 504 : 502; console.error(JSON.stringify({ event: "nexus.research.web_error", durationMs: Date.now() - started, status }));
    return NextResponse.json({ success: false, kind: "web", query, error: status === 504 ? "Pencarian live melampaui batas waktu yang dikonfigurasi." : `Pencarian live gagal: ${error?.message || "provider tidak tersedia"}` }, { status });
  }
}
