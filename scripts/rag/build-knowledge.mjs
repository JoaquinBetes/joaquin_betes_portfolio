#!/usr/bin/env node
/**
 * Genera la base de conocimiento del asistente a partir de los datos del sitio.
 *
 *   npm run rag:build
 *
 * Fuentes:
 *   1. src/app/services/portfolio.service.ts  (experiencia, proyectos, formación, stack…)
 *   2. src/app/i18n/ui.ts                      (bio, textos del hero y "ahora mismo")
 *   3. rag/knowledge/*.{es,en}.md              (conocimiento extra, p. ej. la entrevista)
 *
 * Salidas:
 *   rag/documents.json  fragmentos listos para indexar (se versiona, sirve para revisar)
 *   rag/.sync.sql       SQL que sincroniza la tabla rag_documents (no se versiona)
 *
 * Después de sincronizar, la Edge Function `rag-embed` genera los embeddings
 * de los fragmentos nuevos o modificados.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = join(ROOT, 'rag');
const KNOWLEDGE_DIR = join(OUT_DIR, 'knowledge');
const LANGS = ['es', 'en'];
const SITE_URL = 'https://joaquinbetes.github.io/joaquin_betes_portfolio/';

// ------------------------------------------------------------------
// 1. Cargar los módulos TypeScript del sitio sin Angular
// ------------------------------------------------------------------
async function loadSiteData() {
  const work = join(tmpdir(), `portfolio-rag-${process.pid}`);
  await mkdir(work, { recursive: true });
  await writeFile(join(work, 'angular-core.mjs'), 'export const Injectable = () => (target) => target;\n');

  const transpile = async (rel, outName) => {
    const source = await readFile(join(ROOT, rel), 'utf8');
    let { outputText } = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        experimentalDecorators: true,
      },
    });
    outputText = outputText.replace(/from ['"]@angular\/core['"]/g, "from './angular-core.mjs'");
    await writeFile(join(work, outName), outputText);
    return pathToFileURL(join(work, outName)).href;
  };

  try {
    const serviceUrl = await transpile('src/app/services/portfolio.service.ts', 'portfolio.service.mjs');
    const uiUrl = await transpile('src/app/i18n/ui.ts', 'ui.mjs');
    const { PortfolioService } = await import(serviceUrl);
    const { UI } = await import(uiUrl);
    return { data: new PortfolioService(), UI };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

// ------------------------------------------------------------------
// 2. Construir fragmentos
// ------------------------------------------------------------------
const T = {
  es: {
    person: 'Joaquín Betes',
    profile: 'Perfil',
    contact: 'Contacto y enlaces',
    experience: 'Experiencia',
    project: 'Proyecto',
    education: 'Formación universitaria',
    courses: 'Cursos y certificaciones',
    skills: 'Stack tecnológico',
    trajectory: 'Línea de tiempo',
    role: 'Rol',
    company: 'Empresa',
    period: 'Período',
    location: 'Ubicación',
    did: 'Qué hizo',
    tech: 'Tecnologías',
    links: 'Enlaces',
    context: 'Contexto',
    contexts: { work: 'Profesional', freelance: 'Freelance', academic: 'Académico', personal: 'Personal' },
    status: 'Estado',
    issuer: 'Emisor',
    date: 'Fecha',
    credential: 'Credencial',
    now: 'Hoy',
    kinds: { study: 'Estudio', work: 'Trabajo', award: 'Distinción' },
    confidential: 'Proyecto interno de la empresa (sin capturas ni código públicos por confidencialidad).',
  },
  en: {
    person: 'Joaquín Betes',
    profile: 'Profile',
    contact: 'Contact and links',
    experience: 'Experience',
    project: 'Project',
    education: 'University education',
    courses: 'Courses and certifications',
    skills: 'Tech stack',
    trajectory: 'Timeline',
    role: 'Role',
    company: 'Company',
    period: 'Period',
    location: 'Location',
    did: 'What he did',
    tech: 'Technologies',
    links: 'Links',
    context: 'Context',
    contexts: { work: 'Professional', freelance: 'Freelance', academic: 'Academic', personal: 'Personal' },
    status: 'Status',
    issuer: 'Issuer',
    date: 'Date',
    credential: 'Credential',
    now: 'Present',
    kinds: { study: 'Study', work: 'Work', award: 'Award' },
    confidential: 'Internal company project (no public screenshots or code, for confidentiality).',
  },
};

const bullets = (items) => items.map((i) => `- ${i}`).join('\n');
const techList = (techs) => techs.map((t) => t.label).join(', ');

function buildDocuments({ data, UI }) {
  const docs = [];
  const add = (id, lang, source, title, body) => {
    const content = `${T[lang].person} — ${title}\n\n${body.trim()}`;
    docs.push({ id: `${id}.${lang}`, lang, source, title, content });
  };

  for (const lang of LANGS) {
    const t = T[lang];
    const ui = (key) => UI[key]?.[lang] ?? '';

    // Perfil
    add('profile', lang, 'site:about', t.profile, [
      `${ui('hero.role')}. ${ui('hero.tagline')}`,
      ui('about.lead'),
      ui('about.p1'),
      ui('about.p2'),
      ui('about.p3'),
      `${ui('about.now')}:`,
      bullets([
        `${ui('about.now.k.work')}: ${ui('about.now.work')}`,
        `${ui('about.now.k.degree')}: ${ui('about.now.aus')}`,
        `${ui('about.now.k.study')}: ${ui('about.now.study')}`,
        `${ui('about.now.k.location')}: ${ui('about.now.location')}`,
        `${ui('about.now.k.lang')}: ${ui('about.now.lang')}`,
      ]),
    ].join('\n\n'));

    // Contacto
    add('contact', lang, 'site:contact', t.contact, [
      ui('contact.lead'),
      bullets([
        'Email: betesjoaquin@gmail.com',
        'LinkedIn: https://www.linkedin.com/in/joaquin-betes/',
        'GitHub: https://github.com/JoaquinBetes',
        `Portfolio: ${SITE_URL}`,
        `${t.location}: ${ui('hero.location')}`,
      ]),
    ].join('\n\n'));

    // Experiencia
    for (const job of data.getExperience()) {
      add(`experience-${job.id}`, lang, 'site:experience', `${t.experience}: ${job.company}`, [
        bullets([
          `${t.role}: ${job.role[lang]}`,
          `${t.company}: ${job.company}`,
          `${t.period}: ${job.period[lang]}`,
          ...(job.location ? [`${t.location}: ${job.location[lang]}`] : []),
        ]),
        job.summary[lang],
        `${t.did}:\n${bullets(job.highlights[lang])}`,
        `${t.tech}: ${techList(job.technologies)}`,
      ].join('\n\n'));
    }

    // Proyectos
    for (const p of data.getProjects()) {
      const parts = [
        bullets([
          `${t.context}: ${t.contexts[p.context]}`,
          `${t.role}: ${p.role[lang]}`,
        ]),
        p.summary[lang],
        `${t.did}:\n${bullets(p.highlights[lang])}`,
        `${t.tech}: ${techList(p.technologies)}`,
      ];
      if (p.links?.length) {
        parts.push(`${t.links}:\n${bullets(p.links.map((l) => `${l.label[lang]}: ${l.url}`))}`);
      } else if (p.context === 'work') {
        parts.push(t.confidential);
      }
      add(`project-${p.id}`, lang, 'site:projects', `${t.project}: ${p.title[lang]}`, parts.join('\n\n'));
    }

    // Formación
    add('education', lang, 'site:education', t.education, data
      .getEducation()
      .map((e) => {
        const lines = [`${e.degree[lang]} — ${e.institution}`];
        if (e.period) lines.push(`  ${t.period}: ${e.period[lang]}`);
        if (e.status) lines.push(`  ${t.status}: ${e.status[lang]}`);
        if (e.detail) lines.push(`  ${e.detail[lang]}`);
        return `- ${lines.join('\n')}`;
      })
      .join('\n'));

    add('courses', lang, 'site:education', t.courses, data
      .getCourses()
      .map((c) => {
        const lines = [`${c.title[lang]} — ${t.issuer}: ${c.issuer} — ${t.date}: ${c.date[lang]}`];
        if (c.skills.length) lines.push(`  Skills: ${c.skills.join(', ')}`);
        if (c.credentialUrl) lines.push(`  ${t.credential}: ${c.credentialUrl}`);
        return `- ${lines.join('\n')}`;
      })
      .join('\n'));

    // Stack
    add('skills', lang, 'site:skills', t.skills, [
      ui('skills.lead'),
      bullets(data.getSkillGroups().map((g) => `${g.title[lang]}: ${techList(g.technologies)}`)),
    ].join('\n\n'));

    // Línea de tiempo
    add('trajectory', lang, 'site:trajectory', t.trajectory, bullets(
      data.getTrajectory().map((tr) => {
        const end = tr.current ? t.now : String(tr.end);
        const years = tr.start === tr.end && !tr.current ? String(tr.start) : `${tr.start}–${end}`;
        const note = tr.note ? ` (${tr.note[lang]})` : '';
        return `${years}: ${tr.label[lang]} — ${tr.place} [${t.kinds[tr.kind]}]${note}`;
      }),
    ));
  }
  return docs;
}

// ------------------------------------------------------------------
// 3. Conocimiento extra en Markdown (rag/knowledge/<tema>.<es|en>.md)
//    Cada sección "## Título" se convierte en un fragmento.
// ------------------------------------------------------------------
async function buildKnowledgeDocuments() {
  let files = [];
  try {
    files = await readdir(KNOWLEDGE_DIR);
  } catch {
    return [];
  }
  const docs = [];
  for (const file of files.sort()) {
    const match = /^(.+)\.(es|en)\.md$/.exec(file);
    if (!match) continue;
    const [, topic, lang] = match;
    const raw = (await readFile(join(KNOWLEDGE_DIR, file), 'utf8')).replace(/\r\n/g, '\n');
    const sections = raw.split(/^## +/m).slice(1);
    sections.forEach((section, i) => {
      const [heading, ...rest] = section.split('\n');
      const body = rest.join('\n').trim();
      if (!body) return;
      const slug = heading
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);
      docs.push({
        id: `kb-${topic}-${slug || i}.${lang}`,
        lang,
        source: `knowledge:${topic}`,
        title: heading.trim(),
        content: `${T[lang].person} — ${heading.trim()}\n\n${body}`,
      });
    });
  }
  return docs;
}

// ------------------------------------------------------------------
// 4. Escribir salidas
// ------------------------------------------------------------------
const site = await loadSiteData();
const documents = [...buildDocuments(site), ...(await buildKnowledgeDocuments())].map((d) => ({
  ...d,
  content_hash: createHash('sha256').update(`${d.title}\n${d.content}`).digest('hex'),
}));

const ids = new Set();
for (const d of documents) {
  if (ids.has(d.id)) throw new Error(`ID de fragmento duplicado: ${d.id}`);
  ids.add(d.id);
}

await mkdir(OUT_DIR, { recursive: true });
await writeFile(join(OUT_DIR, 'documents.json'), JSON.stringify(documents, null, 2) + '\n');

const json = JSON.stringify(documents);
if (json.includes('$rag$')) throw new Error('El contenido no puede incluir el delimitador $rag$');
await writeFile(join(OUT_DIR, '.sync.sql'), `select public.rag_sync($rag$${json}$rag$::jsonb);\n`);

const perLang = LANGS.map((l) => `${l}: ${documents.filter((d) => d.lang === l).length}`).join(', ');
console.log(`✔ ${documents.length} fragmentos (${perLang}) → rag/documents.json`);
console.log('✔ SQL de sincronización → rag/.sync.sql');
