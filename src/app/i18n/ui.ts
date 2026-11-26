import { Localized } from '../interfaces/i18n';

/**
 * UI string dictionary. Long-form content (bio, project/experience copy)
 * lives in PortfolioService as localized data; this holds labels, titles
 * and short UI strings.
 */
export const UI: Record<string, Localized> = {
  // Navigation
  'nav.label': { es: 'Principal', en: 'Main' },
  'nav.skip': { es: 'Saltar al contenido', en: 'Skip to content' },
  'nav.about': { es: 'Sobre mí', en: 'About' },
  'nav.experience': { es: 'Experiencia', en: 'Experience' },
  'nav.skills': { es: 'Stack', en: 'Stack' },
  'nav.projects': { es: 'Proyectos', en: 'Projects' },
  'nav.education': { es: 'Formación', en: 'Education' },
  'nav.contact': { es: 'Contacto', en: 'Contact' },
  'nav.menu': { es: 'Menú', en: 'Menu' },
  'nav.menuOpen': { es: 'Abrir menú', en: 'Open menu' },
  'nav.menuClose': { es: 'Cerrar menú', en: 'Close menu' },
  'nav.lang': { es: 'Idioma', en: 'Language' },
  'nav.home': { es: 'Joaquín Betes, inicio', en: 'Joaquín Betes, home' },
  'nav.cta': { es: 'Escribime', en: 'Email me' },

  // Ticker
  'ticker.pause': { es: 'Pausar animación', en: 'Pause animation' },
  'ticker.play': { es: 'Reanudar animación', en: 'Resume animation' },

  // Hero
  'hero.role': { es: 'Data & AI Engineer', en: 'Data & AI Engineer' },
  'hero.tagline': {
    es: 'Construyo asistentes con LLMs, RAG, automatizaciones y pipelines de datos en producción, sobre años de backend y full-stack.',
    en: 'I build LLM assistants, RAG, automations and data pipelines in production, on top of years of backend and full-stack work.',
  },
  'hero.cta.contact': { es: 'Escribime', en: 'Email me' },
  'hero.cta.projects': { es: 'Ver proyectos', en: 'See projects' },
  'hero.location': { es: 'Rosario, Argentina', en: 'Rosario, Argentina' },
  'hero.photoAlt': { es: 'Retrato de Joaquín Betes', en: 'Portrait of Joaquín Betes' },
  'hero.matrix.title': { es: 'Trayectoria 2013–2026', en: 'Career 2013–2026' },
  'hero.matrix.now': { es: 'Hoy', en: 'Now' },
  'hero.matrix.study': { es: 'Estudio', en: 'Study' },
  'hero.matrix.work': { es: 'Trabajo', en: 'Work' },
  'hero.matrix.award': { es: 'Distinción', en: 'Award' },

  // About
  'about.title': { es: 'Del análisis a los datos', en: 'From analysis to data' },
  'about.lead': {
    es: 'Física, sistemas y software: tres formaciones que hoy convergen en datos e inteligencia artificial.',
    en: 'Physics, systems and software: three backgrounds that now converge on data and artificial intelligence.',
  },
  'about.p1': {
    es: 'Soy Analista Universitario de Sistemas (UTN Rosario) y cursé cuatro años de la Licenciatura en Física, una combinación que me dio una base sólida en pensamiento analítico y resolución de problemas. Vivo en Rosario, Argentina.',
    en: "I'm a University Systems Analyst (UTN Rosario) and studied four years of a Physics degree, a mix that gave me a solid foundation in analytical thinking and problem solving. I'm based in Rosario, Argentina.",
  },
  'about.p2': {
    es: 'Me especializo en desarrollo backend .NET y en soluciones de IA: asistentes con LLMs, automatizaciones y flujos de procesamiento de datos. En paralelo curso la Licenciatura en Ciencia de Datos en la Universidad del Gran Rosario (UGR), el rumbo hacia el que oriento mi carrera.',
    en: 'I specialize in .NET backend development and AI solutions: LLM-powered assistants, automations and data-processing pipelines. In parallel I am studying a Data Science degree at Universidad del Gran Rosario (UGR), the direction I am steering my career toward.',
  },
  'about.p3': {
    es: 'Mi formación bilingüe me permite trabajar con equipos y documentación internacionales y aprender de forma continua.',
    en: 'My bilingual background lets me work with international teams and documentation and keep learning continuously.',
  },
  'about.now': { es: 'Ahora mismo', en: 'Right now' },
  'about.now.k.work': { es: 'Trabajo', en: 'Work' },
  'about.now.k.degree': { es: 'Título', en: 'Degree' },
  'about.now.k.study': { es: 'Cursando', en: 'Studying' },
  'about.now.k.location': { es: 'Ubicación', en: 'Location' },
  'about.now.k.lang': { es: 'Idiomas', en: 'Languages' },
  'about.now.work': { es: 'IA y Automatizaciones · Crowe', en: 'AI & Automation · Crowe' },
  'about.now.aus': { es: 'Analista Universitario de Sistemas · UTN', en: 'University Systems Analyst · UTN' },
  'about.now.study': { es: 'Lic. en Ciencia de Datos · UGR', en: 'Data Science degree · UGR' },
  'about.now.location': { es: 'Rosario, Argentina', en: 'Rosario, Argentina' },
  'about.now.lang': { es: 'Español · Inglés', en: 'Spanish · English' },

  // Experience
  'experience.title': { es: 'Experiencia', en: 'Experience' },
  'experience.lead': {
    es: 'IA, automatización y backend en producción, y antes, sistemas web a medida para clientes.',
    en: 'AI, automation and backend in production, and before that, custom web systems for clients.',
  },

  // Skills
  'skills.title': { es: 'Stack', en: 'Stack' },
  'skills.lead': {
    es: 'Tecnologías con las que trabajo a diario, organizadas por área.',
    en: 'Technologies I work with day to day, grouped by area.',
  },

  // Projects
  'projects.title': { es: 'Proyectos', en: 'Projects' },
  'projects.lead': {
    es: 'Trabajo profesional, freelance y académico. Filtrá por tecnología o abrí cada proyecto para ver el detalle.',
    en: 'Professional, freelance and academic work. Filter by technology or open any project for the details.',
  },
  'projects.filter.label': { es: 'Filtrar por tecnología', en: 'Filter by technology' },
  'projects.filter.all': { es: 'Todos', en: 'All' },
  'projects.count': { es: 'proyectos', en: 'projects' },
  'projects.showMore': { es: 'Mostrar todos', en: 'Show all' },
  'projects.showLess': { es: 'Mostrar menos', en: 'Show fewer' },
  'projects.viewMore': { es: 'Ver detalle', en: 'View details' },
  'projects.close': { es: 'Cerrar', en: 'Close' },
  'projects.highlights': { es: 'Qué hice', en: 'What I did' },
  'projects.technologies': { es: 'Tecnologías', en: 'Technologies' },
  'projects.links': { es: 'Enlaces', en: 'Links' },
  'projects.confidential': {
    es: 'Proyecto interno: sin capturas por confidencialidad.',
    en: 'Internal project: no screenshots for confidentiality.',
  },
  'projects.empty': {
    es: 'Ningún proyecto usa todas esas tecnologías juntas.',
    en: 'No project uses all of those technologies together.',
  },
  'projects.reset': { es: 'Quitar filtros', en: 'Clear filters' },
  'context.work': { es: 'Profesional', en: 'Professional' },
  'context.freelance': { es: 'Freelance', en: 'Freelance' },
  'context.academic': { es: 'Académico', en: 'Academic' },
  'context.personal': { es: 'Personal', en: 'Personal' },

  // Education
  'education.title': { es: 'Formación', en: 'Education' },
  'education.lead': {
    es: 'Una base en física y sistemas que hoy continúa en ciencia de datos.',
    en: 'A grounding in physics and systems that now continues into data science.',
  },
  'education.tabs': { es: 'Tipo de formación', en: 'Type of education' },
  'education.tab.degrees': { es: 'Carreras', en: 'Degrees' },
  'education.tab.courses': { es: 'Cursos', en: 'Courses' },
  'education.credential': { es: 'Ver credencial', en: 'View credential' },
  'education.newTab': { es: 'abre en una pestaña nueva', en: 'opens in a new tab' },

  // Contact
  'contact.title': { es: 'Trabajemos juntos', en: "Let's work together" },
  'contact.lead': {
    es: '¿Tenés un proyecto en mente o una oportunidad? Escribime, respondo rápido.',
    en: 'Have a project in mind or an opportunity? Reach out, I reply quickly.',
  },
  'contact.cta': { es: 'Enviar email', en: 'Send an email' },

  // Footer
  'footer.built': { es: 'Diseñado y desarrollado con Angular.', en: 'Designed and built with Angular.' },
  'footer.top': { es: 'Volver arriba', en: 'Back to top' },
};
