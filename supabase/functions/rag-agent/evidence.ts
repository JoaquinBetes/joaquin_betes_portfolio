// Registro de evidencia de una respuesta: cada fragmento o resultado de herramienta
// recibe un número estable que el modelo cita como [n]. Al final se renumeran las
// citas usadas (1, 2, 3…) y se descartan las que no existen.

export type EvidenceKind = 'passage' | 'data' | 'github';

export interface Evidence {
  n: number;
  kind: EvidenceKind;
  /** Id del documento para fragmentos; para datos, la herramienta y su argumento. */
  ref: string;
  title: string;
  source: string;
  text: string;
}

export interface Citation {
  n: number;
  title: string;
  source: string;
  kind: EvidenceKind;
}

export class EvidenceRegistry {
  private readonly items: Evidence[] = [];
  private readonly byRef = new Map<string, Evidence>();

  add(item: Omit<Evidence, 'n'>): Evidence {
    const existing = this.byRef.get(item.ref);
    if (existing) return existing;
    const evidence = { ...item, n: this.items.length + 1 };
    this.items.push(evidence);
    this.byRef.set(item.ref, evidence);
    return evidence;
  }

  get(n: number): Evidence | undefined {
    return this.items[n - 1];
  }

  get all(): readonly Evidence[] {
    return this.items;
  }

  get size(): number {
    return this.items.length;
  }

  /** Todo el texto de la evidencia, para el control de afirmaciones sin respaldo. */
  corpus(): string {
    return this.items.map((e) => `${e.title}\n${e.text}`).join('\n');
  }

  /** Evidencia formateada para un prompt (verificación, evaluación de puesto). */
  render(maxChars = 1800): string {
    return this.items.map((e) => `[${e.n}] ${e.title}\n${e.text.slice(0, maxChars)}`).join('\n\n---\n\n');
  }

  /** Renumera una lista de citas (en orden de aparición) para mostrarlas como 1, 2, 3… */
  renumber(groups: number[][]): { groups: number[][]; citations: Citation[] } {
    const map = new Map<number, number>();
    const citations: Citation[] = [];
    const out = groups.map((ns) =>
      ns.flatMap((n) => {
        const evidence = this.get(n);
        if (!evidence) return [];
        if (!map.has(n)) {
          map.set(n, map.size + 1);
          citations.push({ n: map.size, title: evidence.title, source: evidence.source, kind: evidence.kind });
        }
        return [map.get(n)!];
      }),
    );
    return { groups: out, citations };
  }

  /**
   * Normaliza las citas del texto: "[1, 3]" → "[1][3]", descarta números inexistentes
   * y renumbera en orden de aparición. Devuelve el texto final y la lista de fuentes.
   */
  finalize(text: string): { text: string; citations: Citation[] } {
    const map = new Map<number, number>();
    const citations: Citation[] = [];
    const out = text.replace(/\[(\d{1,3}(?:\s*[,;]\s*\d{1,3})*)\]/g, (_, group: string) =>
      group
        .split(/[,;]/)
        .map((v) => Number(v.trim()))
        .map((n) => {
          const evidence = this.get(n);
          if (!evidence) return '';
          if (!map.has(n)) {
            map.set(n, map.size + 1);
            citations.push({ n: map.size, title: evidence.title, source: evidence.source, kind: evidence.kind });
          }
          return `[${map.get(n)}]`;
        })
        .join(''),
    );
    // Quita el espacio que deja una cita descartada antes de un signo ("dato [9]." → "dato."),
    // sin tocar nombres que empiezan con punto (".NET").
    return { text: out.replace(/[ \t]+([.,;:])(?=\s|$)/g, '$1').trim(), citations };
  }
}
