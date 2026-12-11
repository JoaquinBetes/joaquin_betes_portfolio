// Herramientas del agente. Cada una devuelve datos verificables y los registra como
// evidencia numerada, para que la respuesta pueda citarlos.
import { rpc } from '../_shared/db.ts';
import { FunctionCall, FunctionDeclaration, Llm } from '../_shared/llm.ts';
import { EvidenceRegistry } from './evidence.ts';
import { hybridSearch, rerank, SECTION_KINDS } from './retrieval.ts';
import type { Lang, StepTool, Trace } from './types.ts';

export const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'search_portfolio',
    description:
      "Hybrid search (meaning + keywords) over the texts of Joaquín's portfolio. Returns numbered evidence passages. " +
      'Use it for descriptive questions: what he did in a job or project, how, responsibilities, bio, education details, contact. ' +
      'Write the query as a short, specific search phrase in the conversation language. ' +
      'You may call it several times with different queries for multi-part questions.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: { type: 'STRING', description: 'Specific search phrase.' },
        sections: {
          type: 'ARRAY',
          description:
            'Optional: restrict to these sections. "knowledge" holds his own interview answers: availability, remote work, ' +
            'what roles he wants, languages, how he works, leadership, tools, interests and reading. It is always searched.',
          items: { type: 'STRING', enum: [...SECTION_KINDS] },
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'technology_usage',
    description:
      'Exact structured data about one technology: the jobs, projects and courses where it appears, and the professional time ' +
      'with it computed from job dates (overlaps counted once). Use it for "how many years/months with X", "has he used X", ' +
      '"where did he use X". Never compute durations yourself.',
    parameters: {
      type: 'OBJECT',
      properties: { technology: { type: 'STRING', description: 'Technology name as the user wrote it, e.g. ".NET", "Python", "RAG".' } },
      required: ['technology'],
    },
  },
  {
    name: 'list_projects',
    description:
      'Exact list of projects, optionally filtered by a technology and/or a context. Use it for "which projects…", ' +
      '"how many projects…", "projects with X".',
    parameters: {
      type: 'OBJECT',
      properties: {
        technology: { type: 'STRING', description: 'Optional technology filter.' },
        context: { type: 'STRING', enum: ['work', 'freelance', 'academic', 'personal'], description: 'Optional context filter.' },
      },
    },
  },
  {
    name: 'career_timeline',
    description:
      'Jobs in chronological order with computed durations, total professional time, education and courses. ' +
      'Use it for "how long", "where did he work the longest", "how much experience", chronology questions.',
    parameters: { type: 'OBJECT', properties: {} },
  },
  {
    name: 'report_missing_info',
    description:
      'Call this when the portfolio does not contain what was asked (after searching), so the owner can add it later. ' +
      'Then tell the user you do not have that detail.',
    parameters: {
      type: 'OBJECT',
      properties: { topic: { type: 'STRING', description: 'Short description of the missing information.' } },
      required: ['topic'],
    },
  },
];

const LABELS: Record<Lang, Record<string, string>> = {
  es: {
    technology_usage: 'Datos estructurados: uso de',
    list_projects: 'Datos estructurados: proyectos',
    career_timeline: 'Datos estructurados: trayectoria',
  },
  en: {
    technology_usage: 'Structured data: use of',
    list_projects: 'Structured data: projects',
    career_timeline: 'Structured data: career timeline',
  },
};

const str = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

interface ToolContext {
  llm: Llm;
  lang: Lang;
  question: string;
  evidence: EvidenceRegistry;
  trace: Trace;
}

/** Ejecuta una llamada del modelo y devuelve la respuesta que se le pasa de vuelta. */
export async function runTool(call: FunctionCall, ctx: ToolContext): Promise<Record<string, unknown>> {
  const { name, args } = call;
  ctx.trace.tools.push(name);
  const label = LABELS[ctx.lang];
  try {
    switch (name) {
      case 'search_portfolio': {
        const query = str(args.query, 200) || ctx.question;
        const sections = Array.isArray(args.sections) ? args.sections.map((s) => str(s, 20)) : undefined;
        return await ctx.trace.step('search_portfolio', query, async () => {
          const vector = await ctx.llm.embed(query);
          const candidates = await hybridSearch(query, vector, ctx.lang, { kinds: sections });
          const { hits, lowRelevance } = await rerank(ctx.llm, `${ctx.question}\n(${query})`, candidates);
          for (const h of hits) ctx.trace.retrieved.push({ id: h.id, score: h.score, similarity: h.similarity });
          return {
            ...(lowRelevance ? { note: 'No passage looks clearly relevant. If the answer is not here, say so.' } : {}),
            results: hits.map((h) => {
              const e = ctx.evidence.add({
                kind: 'passage',
                ref: h.id,
                title: h.title,
                source: h.source,
                text: `${h.context}\n${h.content}`,
              });
              return { evidence_id: e.n, title: h.title, text: e.text };
            }),
          };
        });
      }
      case 'technology_usage': {
        const tech = str(args.technology, 60);
        return await structured(ctx, 'technology_usage', tech, `${label.technology_usage} ${tech}`, () =>
          rpc('rag_technology_usage', { q: tech, lang: ctx.lang }),
        );
      }
      case 'list_projects': {
        const tech = str(args.technology, 60) || null;
        const context = str(args.context, 20) || null;
        const arg = [tech, context].filter(Boolean).join(' · ');
        return await structured(ctx, 'list_projects', arg, `${label.list_projects}${arg ? ` (${arg})` : ''}`, () =>
          rpc('rag_list_projects', { tech, ctx: context, lang: ctx.lang }),
        );
      }
      case 'career_timeline':
        return await structured(ctx, 'career_timeline', undefined, label.career_timeline, () =>
          rpc('rag_career_timeline', { lang: ctx.lang }),
        );
      case 'report_missing_info': {
        const topic = str(args.topic, 120);
        return await ctx.trace.step('report_missing_info', topic, async () => {
          if (topic) ctx.trace.flags.push(`missing:${topic}`);
          return { ok: true };
        });
      }
      default:
        return { error: `unknown tool ${name}` };
    }
  } catch (e) {
    console.error(`tool ${name}`, e);
    return { error: 'tool_failed', message: 'This tool failed; answer with what you have or say the detail is unavailable.' };
  }
}

async function structured(
  ctx: ToolContext,
  tool: StepTool,
  arg: string | undefined,
  title: string,
  load: () => Promise<unknown>,
): Promise<Record<string, unknown>> {
  return ctx.trace.step(tool, arg, async () => {
    const data = await load();
    const e = ctx.evidence.add({
      kind: 'data',
      ref: `${tool}:${arg ?? ''}`,
      title,
      source: `data:${tool}`,
      text: JSON.stringify(data),
    });
    return { evidence_id: e.n, data };
  });
}
