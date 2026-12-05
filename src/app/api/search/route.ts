import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchKind = "web" | "scholar";

type AcademicRecord = {
  title: string;
  authors: string[];
  year?: number;
  doi?: string;
  url?: string;
  journal?: string;
  publisher?: string;
  type?: string;
  citationCount?: number;
  snippet: string;
};

function safeText(value: unknown, max = 500): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

async function fetchCrossref(query: string, rows: number): Promise<AcademicRecord[]> {
  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query.bibliographic", query);
  url.searchParams.set("rows", String(rows));
  url.searchParams.set("select", "DOI,title,author,published-print,published-online,container-title,publisher,type,is-referenced-by-count,URL");

  const response = await fetch(url, {
    headers: { "User-Agent": "NEXSUS-AI/3.1 (mailto:contact@example.invalid)" },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`Crossref HTTP ${response.status}`);

  const payload = await response.json();
  const items = Array.isArray(payload?.message?.items) ? payload.message.items : [];
  return items.map((item: any) => {
    const dateParts = item["published-print"]?.["date-parts"]?.[0]
      || item["published-online"]?.["date-parts"]?.[0];
    const authors = Array.isArray(item.author)
      ? item.author.map((a: any) => [a.family, a.given].filter(Boolean).join(", ").trim()).filter(Boolean)
      : [];
    return {
      title: safeText(Array.isArray(item.title) ? item.title[0] : item.title, 300),
      authors,
      year: Array.isArray(dateParts) && typeof dateParts[0] === "number" ? dateParts[0] : undefined,
      doi: safeText(item.DOI, 200) || undefined,
      url: safeText(item.URL, 500) || (item.DOI ? `https://doi.org/${item.DOI}` : undefined),
      journal: safeText(Array.isArray(item["container-title"]) ? item["container-title"][0] : item["container-title"], 200) || undefined,
      publisher: safeText(item.publisher, 200) || undefined,
      type: safeText(item.type, 100) || undefined,
      citationCount: typeof item["is-referenced-by-count"] === "number" ? item["is-referenced-by-count"] : undefined,
      snippet: [
        Array.isArray(item["container-title"]) ? item["container-title"][0] : "",
        typeof dateParts?.[0] === "number" ? String(dateParts[0]) : "",
        item.type ? String(item.type) : "",
      ].filter(Boolean).join(" · "),
    };
  });
}

async function fetchOpenAlex(query: string, rows: number): Promise<AcademicRecord[]> {
  const url = new URL("https://api.openalex.org/works");
  url.searchParams.set("search", query);
  url.searchParams.set("per-page", String(rows));
  url.searchParams.set("select", "title,authorships,publication_year,doi,primary_location,cited_by_count,type");

  const response = await fetch(url, {
    headers: { "User-Agent": "NEXSUS-AI/3.1" },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`OpenAlex HTTP ${response.status}`);

  const payload = await response.json();
  const items = Array.isArray(payload?.results) ? payload.results : [];
  return items.map((item: any) => {
    const source = item.primary_location?.source?.display_name;
    const doiUrl = safeText(item.doi, 500);
    const doi = doiUrl ? doiUrl.replace(/^https?:\/\/doi\.org\//i, "") : undefined;
    return {
      title: safeText(item.title, 300),
      authors: Array.isArray(item.authorships)
        ? item.authorships.map((a: any) => safeText(a.author?.display_name, 200)).filter(Boolean)
        : [],
      year: typeof item.publication_year === "number" ? item.publication_year : undefined,
      doi,
      url: doiUrl || undefined,
      journal: safeText(source, 200) || undefined,
      type: safeText(item.type, 100) || undefined,
      citationCount: typeof item.cited_by_count === "number" ? item.cited_by_count : undefined,
      snippet: [source, item.publication_year ? String(item.publication_year) : ""].filter(Boolean).join(" · "),
    };
  });
}

async function searchWeb(query: string, num: number) {
  const { default: ZAI } = await import("z-ai-web-dev-sdk");
  const zai = await ZAI.create();
  const results = await (zai as any).functions.invoke("web_search", { query, num });
  if (!Array.isArray(results)) throw new Error("Provider live search did not return an array.");
  return results.map((r: any) => ({
    title: safeText(r.name || r.title, 300),
    url: safeText(r.url, 500),
    snippet: safeText(r.snippet, 800),
    host: safeText(r.host_name, 200),
    date: safeText(r.date, 100),
  })).filter((r: any) => r.title && r.url);
}

export async function POST(req: NextRequest) {
  let body: { query?: string; num?: number; kind?: SearchKind; doi?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }); }

  const query = safeText(body.query, 500);
  const doi = safeText(body.doi, 300);
  const num = typeof body.num === "number" && body.num > 0 && body.num <= 10 ? Math.floor(body.num) : 5;
  if (!query && !doi) return NextResponse.json({ error: "Query atau DOI diperlukan" }, { status: 400 });

  if (doi) {
    const doiQuery = doi.replace(/^https?:\/\/doi\.org\//i, "");
    try {
      const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doiQuery)}`, {
        headers: { "User-Agent": "NEXSUS-AI/3.1 (mailto:contact@example.invalid)" },
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(`Crossref HTTP ${response.status}`);
      const payload = await response.json();
      const item = payload?.message;
      const dateParts = item["published-print"]?.["date-parts"]?.[0] || item["published-online"]?.["date-parts"]?.[0];
      const record: AcademicRecord = {
        title: safeText(Array.isArray(item?.title) ? item.title[0] : item?.title, 300),
        authors: Array.isArray(item?.author) ? item.author.map((a: any) => [a.family, a.given].filter(Boolean).join(", ")) : [],
        year: Array.isArray(dateParts) ? dateParts[0] : undefined,
        doi: safeText(item?.DOI, 200),
        url: safeText(item?.URL, 500) || `https://doi.org/${doiQuery}`,
        journal: safeText(Array.isArray(item["container-title"]) ? item["container-title"][0] : item["container-title"], 200),
        publisher: safeText(item?.publisher, 200),
        type: safeText(item?.type, 100),
        citationCount: typeof item?.["is-referenced-by-count"] === "number" ? item["is-referenced-by-count"] : undefined,
        snippet: "",
      };
      return NextResponse.json({ success: true, kind: "doi", verified: true, query: doiQuery, record }, { headers: { "Cache-Control": "no-store" } });
    } catch (error: any) {
      return NextResponse.json({ success: false, verified: false, error: `Verifikasi DOI gagal: ${error?.message || "provider tidak tersedia"}` }, { status: 502 });
    }
  }

  if (body.kind === "scholar") {
    const errors: string[] = [];
    let records: AcademicRecord[] = [];
    try { records = await fetchCrossref(query, num); } catch (error: any) { errors.push(`Crossref: ${error?.message || "gagal"}`); }
    if (records.length < num) {
      try {
        const extra = await fetchOpenAlex(query, num);
        const keys = new Set(records.map((r) => `${r.doi || ""}|${r.title.toLowerCase()}`));
        for (const record of extra) if (!keys.has(`${record.doi || ""}|${record.title.toLowerCase()}`)) records.push(record);
      } catch (error: any) { errors.push(`OpenAlex: ${error?.message || "gagal"}`); }
    }
    records = records.slice(0, num);
    return NextResponse.json({ success: records.length > 0, kind: "scholar", query, records, verification: { providers: ["Crossref", "OpenAlex"], errors, noReferencesInvented: true } }, { status: records.length ? 200 : 502, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const results = await searchWeb(query, num);
    return NextResponse.json({ success: true, kind: "web", query, results, verification: { liveProviderResult: true, noReferencesInvented: true } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    return NextResponse.json({ success: false, kind: "web", query, error: `Pencarian live gagal: ${error?.message || "provider tidak tersedia"}` }, { status: 502 });
  }
}
