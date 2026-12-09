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
 * Salidas (se versionan, sirven para revisar qué sabe el asistente):
 *   rag/documents.json   fragmentos para la búsqueda híbrida. Cada uno lleva `kind`
 *                        (tipo de sección) y `context` (una frase que lo ubica: de qué
 *                        trabajo o proyecto viene), que se indexan junto al contenido.
 *   rag/structured.json  los mismos datos en forma de tablas (experiencias con fechas,
 *                        proyectos, tecnologías…) para las herramientas del agente.
 *
 * Para publicarlos: `npm run rag:sync` (ver rag/README.md).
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
    ctx: {
      profile: 'Perfil general de Joaquín Betes: quién es, rol actual, formación, ubicación e idiomas.',
      contact: 'Datos de contacto y enlaces públicos de Joaquín Betes.',
      experience: (job, techs) => `Experiencia laboral de Joaquín Betes en ${job.company} como ${job.role.es} (${job.period.es}). Tecnologías: ${techs}.`,
      project: (p, ctxLabel, company, techs) =>
        `Proyecto ${ctxLabel.toLowerCase()} de Joaquín Betes${company ? ` en ${company}` : ''}: ${p.title.es}. Tecnologías: ${techs}.`,
      education: 'Formación universitaria y estudios de Joaquín Betes, con períodos y estado.',
      courses: 'Cursos y certificaciones de Joaquín Betes, con emisor y fecha.',
      skills: 'Stack tecnológico de Joaquín Betes agrupado por área.',
      trajectory: 'Línea de tiempo de la carrera de Joaquín Betes: estudios, trabajos y distinciones por año.',
      knowledge: (topic, heading) => `Información adicional sobre Joaquín Betes (tema: ${topic}): ${heading}.`,
    },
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
    ctx: {
      profile: 'General profile of Joaquín Betes: who he is, current role, education, location and languages.',
      contact: 'Contact details and public links of Joaquín Betes.',
      experience: (job, techs) => `Work experience of Joaquín Betes at ${job.company} as ${job.role.en} (${job.period.en}). Technologies: ${techs}.`,
      project: (p, ctxLabel, company, techs) =>
        `${ctxLabel} project by Joaquín Betes${company ? ` at ${company}` : ''}: ${p.title.en}. Technologies: ${techs}.`,
      education: 'University education and studies of Joaquín Betes, with periods and status.',
      courses: 'Courses and certifications of Joaquín Betes, with issuer and date.',
      skills: 'Tech stack of Joaquín Betes grouped by area.',
      trajectory: 'Career timeline of Joaquín Betes: studies, jobs and awards by year.',
      knowledge: (topic, heading) => `Additional information about Joaquín Betes (topic: ${topic}): ${heading}.`,
    },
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

/** Trabajo al que pertenece un proyecto: por convención el id del proyecto empieza con el del trabajo. */
const projectExperience = (project, experience) => experience.find((job) => project.id.startsWith(`${job.id}-`));

function buildDocuments({ data, UI }) {
  const docs = [];
  const add = (id, lang, kind, source, title, context, body) => {
    const content = `${T[lang].person} — ${title}\n\n${body.trim()}`;
    docs.push({ id: `${id}.${lang}`, lang, kind, source, title, context, content });
  };
  const experience = data.getExperience();

  for (const lang of LANGS) {
    const t = T[lang];
    const ui = (key) => UI[key]?.[lang] ?? '';

    // Perfil
    add('profile', lang, 'profile', 'site:about', t.profile, t.ctx.profile, [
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
    add('contact', lang, 'contact', 'site:contact', t.contact, t.ctx.contact, [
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
    for (const job of experience) {
      add(`experience-${job.id}`, lang, 'experience', 'site:experience', `${t.experience}: ${job.company}`, t.ctx.experience(job, techList(job.technologies)), [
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
      const company = projectExperience(p, experience)?.company;
      const context = t.ctx.project(p, t.contexts[p.context], company, techList(p.technologies));
      add(`project-${p.id}`, lang, 'project', 'site:projects', `${t.project}: ${p.title[lang]}`, context, parts.join('\n\n'));
    }

    // Formación
    add('education', lang, 'education', 'site:education', t.education, t.ctx.education, data
      .getEducation()
      .map((e) => {
        const lines = [`${e.degree[lang]} — ${e.institution}`];
        if (e.period) lines.push(`  ${t.period}: ${e.period[lang]}`);
        if (e.status) lines.push(`  ${t.status}: ${e.status[lang]}`);
        if (e.detail) lines.push(`  ${e.detail[lang]}`);
        return `- ${lines.join('\n')}`;
      })
      .join('\n'));

    add('courses', lang, 'courses', 'site:education', t.courses, t.ctx.courses, data
      .getCourses()
      .map((c) => {
        const lines = [`${c.title[lang]} — ${t.issuer}: ${c.issuer} — ${t.date}: ${c.date[lang]}`];
        if (c.skills.length) lines.push(`  Skills: ${c.skills.join(', ')}`);
        if (c.credentialUrl) lines.push(`  ${t.credential}: ${c.credentialUrl}`);
        return `- ${lines.join('\n')}`;
      })
      .join('\n'));

    // Stack
    add('skills', lang, 'skills', 'site:skills', t.skills, t.ctx.skills, [
      ui('skills.lead'),
      bullets(data.getSkillGroups().map((g) => `${g.title[lang]}: ${techList(g.technologies)}`)),
    ].join('\n\n'));

    // Línea de tiempo
    add('trajectory', lang, 'trajectory', 'site:trajectory', t.trajectory, t.ctx.trajectory, bullets(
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
        kind: 'knowledge',
        source: `knowledge:${topic}`,
        title: heading.trim(),
        context: T[lang].ctx.knowledge(topic, heading.trim()),
        content: `${T[lang].person} — ${heading.trim()}\n\n${body}`,
      });
    });
  }
  return docs;
}

// ------------------------------------------------------------------
// 4. Datos estructurados para las herramientas del agente
// ------------------------------------------------------------------
/** Formas en que la gente escribe cada tecnología (además de su id y su etiqueta). */
const TECH_ALIASES = {
  dotnet: ['.net', 'net', '.net core', 'dot net'],
  aspnet: ['asp.net', 'asp.net core', 'aspnet core', 'web api'],
  csharp: ['c#', 'c sharp'],
  typescript: ['ts'],
  javascript: ['js', 'ecmascript'],
  node: ['nodejs', 'node.js', 'node'],
  nextjs: ['next', 'next.js'],
  react: ['reactjs', 'react.js'],
  angular: ['angularjs'],
  llm: ['llm', 'llms', 'rag', 'retrieval augmented generation', 'ia generativa', 'generative ai', 'genai'],
  vector: ['pgvector', 'embeddings', 'vector database', 'vector db', 'busqueda vectorial', 'búsqueda vectorial', 'base vectorial'],
  postgres: ['postgres', 'postgresql', 'psql'],
  sqlserver: ['sql server', 'mssql', 'ms sql'],
  mysql: ['mariadb'],
  mongodb: ['mongo'],
  sklearn: ['scikit learn', 'scikit'],
  vercelai: ['vercel ai', 'ai sdk'],
  openai: ['gpt', 'chatgpt', 'openai api'],
  anthropic: ['anthropic api', 'claude api'],
  mcp: ['model context protocol'],
  powerautomate: ['power automate', 'power platform'],
  ubuntu: ['linux'],
  googlemaps: ['google maps', 'maps api'],
  entityframework: ['ef', 'ef core', 'entity framework core'],
  playwright: ['rpa', 'web scraping', 'scraping'],
  n8n: ['n8n.io'],
  pandas: ['dataframes'],
  git: ['control de versiones', 'version control'],
  docker: ['containers', 'contenedores'],
};

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** "Apr 2025", "2021" → fecha; `end` lleva al último día del mes o del año. */
function parseDate(text, end) {
  const t = text.trim().toLowerCase();
  const month = /^([a-z]{3})[a-z]*\.?\s+(\d{4})$/.exec(t);
  if (month && MONTHS[month[1]]) {
    const y = Number(month[2]);
    const m = MONTHS[month[1]];
    return end ? iso(y, m, lastDay(y, m)) : iso(y, m, 1);
  }
  const year = /^(\d{4})$/.exec(t);
  if (year) return end ? iso(Number(year[1]), 12, 31) : iso(Number(year[1]), 1, 1);
  return null;
}

/** Período en inglés ("Apr 2025 – Oct 2026", "Oct 2026 – Present") → fechas de inicio y fin. */
function parsePeriod(periodEn) {
  const [from, to = from] = periodEn.split(/\s+[–-]\s+/);
  const current = /present/i.test(to);
  const start = parseDate(from, false);
  if (!start) throw new Error(`Período sin fecha de inicio reconocible: "${periodEn}"`);
  const endDate = current ? null : parseDate(to, true);
  if (!current && !endDate) throw new Error(`Período sin fecha de fin reconocible: "${periodEn}"`);
  return { start_date: start, end_date: endDate, is_current: current };
}

function buildStructured({ data }) {
  const experience = data.getExperience();
  const projects = data.getProjects();
  const technologies = new Map();
  const groupsOf = new Map();
  const remember = (tech) => {
    if (!technologies.has(tech.name)) technologies.set(tech.name, tech);
  };

  for (const group of data.getSkillGroups()) {
    for (const tech of group.technologies) {
      remember(tech);
      groupsOf.set(tech.name, [...(groupsOf.get(tech.name) ?? []), group.title]);
    }
  }
  experience.forEach((job) => job.technologies.forEach(remember));
  projects.forEach((p) => p.technologies.forEach(remember));

  const norm = (v) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const techBySkill = (skill) =>
    [...technologies.values()].find(
      (t) => norm(t.name) === norm(skill) || norm(t.label) === norm(skill) || (TECH_ALIASES[t.name] ?? []).some((a) => norm(a) === norm(skill)),
    );

  const item_technologies = [];
  const link = (item_kind, item_id, techs) =>
    techs.forEach((t) => item_technologies.push({ item_kind, item_id, tech_id: t.name }));

  const experiences = experience.map((job, sort) => {
    link('experience', job.id, job.technologies);
    return {
      id: job.id,
      company: job.company,
      role: job.role,
      period: job.period,
      location: job.location ?? null,
      summary: job.summary,
      ...parsePeriod(job.period.en),
      sort,
    };
  });

  const projectRows = projects.map((p, sort) => {
    link('project', p.id, p.technologies);
    return {
      id: p.id,
      title: p.title,
      context: p.context,
      role: p.role,
      summary: p.summary,
      experience_id: projectExperience(p, experience)?.id ?? null,
      links: (p.links ?? []).map((l) => ({ label: l.label, url: l.url })),
      featured: Boolean(p.featured),
      sort,
    };
  });

  const courses = data.getCourses().map((c, sort) => {
    link('course', c.id, c.skills.map(techBySkill).filter(Boolean));
    return {
      id: c.id,
      title: c.title,
      issuer: c.issuer,
      date: c.date,
      issued_on: parseDate(c.date.en, false),
      credential_url: c.credentialUrl ?? null,
      sort,
    };
  });

  const education = data.getEducation().map((e, sort) => ({
    id: e.id,
    degree: e.degree,
    institution: e.institution,
    period: e.period ?? null,
    status: e.status ?? null,
    detail: e.detail ?? null,
    sort,
  }));

  return {
    technologies: [...technologies.values()]
      .map((t) => ({ id: t.name, label: t.label, aliases: TECH_ALIASES[t.name] ?? [], groups: groupsOf.get(t.name) ?? [] }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    experiences,
    projects: projectRows,
    courses,
    education,
    item_technologies,
  };
}

// ------------------------------------------------------------------
// 5. Escribir salidas
// ------------------------------------------------------------------
const site = await loadSiteData();
const documents = [...buildDocuments(site), ...(await buildKnowledgeDocuments())].map((d) => ({
  ...d,
  content_hash: createHash('sha256').update(`${d.kind}\n${d.title}\n${d.context}\n${d.content}`).digest('hex'),
}));

const ids = new Set();
for (const d of documents) {
  if (ids.has(d.id)) throw new Error(`ID de fragmento duplicado: ${d.id}`);
  ids.add(d.id);
}

const structured = buildStructured(site);

await mkdir(OUT_DIR, { recursive: true });
await writeFile(join(OUT_DIR, 'documents.json'), JSON.stringify(documents, null, 2) + '\n');
await writeFile(join(OUT_DIR, 'structured.json'), JSON.stringify(structured, null, 2) + '\n');

const perLang = LANGS.map((l) => `${l}: ${documents.filter((d) => d.lang === l).length}`).join(', ');
console.log(`✔ ${documents.length} fragmentos (${perLang}) → rag/documents.json`);
console.log(
  `✔ ${structured.experiences.length} experiencias, ${structured.projects.length} proyectos, ` +
    `${structured.technologies.length} tecnologías → rag/structured.json`,
);
console.log('  Para publicarlos: npm run rag:sync');
