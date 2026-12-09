/**
 * Formato mínimo y seguro para las respuestas del asistente, sin innerHTML:
 * párrafos, listas con "- ", **negrita**, URLs y emails como enlaces, y citas [n].
 */
export type Inline =
  | { kind: 'text'; value: string }
  | { kind: 'bold'; value: string }
  | { kind: 'link'; value: string; href: string }
  | { kind: 'cite'; n: number };

export type Block = { kind: 'p'; inlines: Inline[] } | { kind: 'ul'; items: Inline[][] };

const TOKEN = /(\*\*[^*\n]+\*\*|\[\d{1,2}\]|https?:\/\/[^\s)<>]+|[\w.+-]+@[\w-]+\.[\w.-]+)/g;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const token = match[0];
    const start = match.index ?? 0;
    // El espacio antes de una cita se descarta: la cita va pegada a la palabra.
    const before = text.slice(last, start);
    const isCite = token.startsWith('[');
    const lead = isCite ? before.replace(/[ \t]+$/, '') : before;
    if (lead) out.push({ kind: 'text', value: lead });
    if (isCite) {
      out.push({ kind: 'cite', n: Number(token.slice(1, -1)) });
    } else if (token.startsWith('**')) {
      out.push({ kind: 'bold', value: token.slice(2, -2) });
    } else {
      // Puntuación final pegada a la URL ("…/repo.") queda afuera del enlace.
      const trimmed = token.replace(/[.,;:!?]+$/, '');
      const href = trimmed.includes('@') && !trimmed.startsWith('http') ? `mailto:${trimmed}` : trimmed;
      out.push({ kind: 'link', value: trimmed, href });
      if (trimmed.length < token.length) out.push({ kind: 'text', value: token.slice(trimmed.length) });
    }
    last = start + token.length;
  }
  if (last < text.length) out.push({ kind: 'text', value: text.slice(last) });
  return out;
}

export function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: Inline[][] | null = null;

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ kind: 'p', inlines: parseInline(paragraph.join(' ')) });
    paragraph = [];
  };
  const flushList = () => {
    if (list?.length) blocks.push({ kind: 'ul', items: list });
    list = null;
  };

  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const item = /^[-*•]\s+(.*)$/.exec(line);
    if (item) {
      flushParagraph();
      (list ??= []).push(parseInline(item[1]));
    } else if (!line) {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();
  return blocks;
}
