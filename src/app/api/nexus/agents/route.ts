import { NextRequest, NextResponse } from "next/server";
import { routeTask, getAgentGuidance, NEXUS_MODULES } from "@/lib/nexus/router";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const definitions = {
  research: { task: "Retrieve and verify evidence; cite only real sources.", tools: ["web_search", "crossref", "openalex", "doi_lookup"] },
  coding: { task: "Diagnose, design, implement, review, test, and document software.", tools: ["chat", "repository_context"] },
  data: { task: "Analyze datasets, statistics, spreadsheet logic, and visualizations.", tools: ["chat", "data_validation"] },
  mathematics: { task: "Solve and verify mathematical problems with explicit assumptions.", tools: ["chat", "calculation"] },
  writing: { task: "Draft, summarize, translate, edit, and structure professional writing.", tools: ["chat"] },
  vision: { task: "Perform OCR and analyze objects, charts, diagrams, and documents.", tools: ["vision"] },
};

export async function POST(req: NextRequest) {
  let body: { prompt?: string; agents?: Array<keyof typeof definitions> };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }); }

  const prompt = (body.prompt || "").trim().slice(0, 8_000);
  if (!prompt) return NextResponse.json({ error: "Prompt diperlukan" }, { status: 400 });

  const primary = routeTask(prompt);
  const requested = Array.isArray(body.agents) ? body.agents.filter((agent) => agent in definitions) : [];
  const unique = [...new Set(requested.length ? requested : [primary.agent === "coder" ? "coding" : primary.agent === "researcher" ? "research" : primary.agent === "analyst" ? "data" : "writing"] as Array<keyof typeof definitions>)];

  const plan = unique.map((agent) => ({
    agent,
    ...definitions[agent],
    guidance: getAgentGuidance(primary.agent),
  }));

  return NextResponse.json({
    success: true,
    route: primary,
    modules: NEXUS_MODULES.map((m) => m.id),
    plan,
    coordination: {
      mode: "deterministic-plan",
      steps: ["route task", "execute specialist plans", "cross-check assumptions", "merge with explicit uncertainty", "return user-facing answer"],
      note: "This endpoint plans specialist work; it does not claim that external agents or tools were executed until a provider-backed execution result exists.",
    },
  });
}
