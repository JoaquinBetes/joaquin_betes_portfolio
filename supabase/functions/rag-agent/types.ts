export type Lang = 'es' | 'en';
export type Mode = 'chat' | 'fit';
export type ChatMessage = { role: 'user' | 'assistant'; content: string };

/** Nombre de cada paso visible en la interfaz (el front los traduce). */
export type StepTool =
  | 'understand'
  | 'cache'
  | 'search_portfolio'
  | 'technology_usage'
  | 'list_projects'
  | 'career_timeline'
  | 'github_activity'
  | 'report_missing_info'
  | 'extract_requirements'
  | 'gather_evidence'
  | 'assess_fit'
  | 'verify';

export interface StepEvent {
  type: 'step';
  id: number;
  tool: StepTool;
  status: 'start' | 'done';
  arg?: string;
  ms?: number;
}

export type AgentEvent =
  | { type: 'meta'; mode: Mode; lang: Lang }
  | StepEvent
  | { type: 'delta'; text: string }
  | { type: 'citations'; items: { n: number; title: string; source: string; kind: string }[] }
  | { type: 'fit'; report: FitReport }
  | { type: 'done'; cached?: boolean }
  | { type: 'error'; code: 'quota_exceeded' | 'unavailable' }
  | { type: 'debug'; data: Record<string, unknown> };

export interface FitRow {
  requirement: string;
  priority: 'must' | 'nice';
  verdict: 'meets' | 'partial' | 'gap';
  evidence: string;
  citations: number[];
}

export interface FitReport {
  role: string;
  summary: string;
  rows: FitRow[];
  strengths: string[];
  gaps: string[];
}

/** Lo que se emite y se registra durante un pedido. */
export interface Trace {
  emit: (event: AgentEvent) => void;
  /** Envuelve un paso: emite inicio/fin con duración. */
  step: <T>(tool: StepTool, arg: string | undefined, fn: () => Promise<T>) => Promise<T>;
  tools: string[];
  flags: string[];
  retrieved: { id: string; score: number; similarity: number }[];
}
