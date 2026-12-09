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
  'projects.pager': { es: 'Recorrer proyectos', en: 'Browse projects' },
  'projects.prev': { es: 'Anterior', en: 'Previous' },
  'projects.next': { es: 'Siguiente', en: 'Next' },
  'projects.position': { es: 'Proyecto', en: 'Project' },
  'experience.more': { es: 'Ver más logros', en: 'Show more' },
  'experience.less': { es: 'Ver menos', en: 'Show less' },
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

  // Assistant (RAG)
  'assistant.title': { es: 'Preguntale a mi IA', en: 'Ask my AI' },
  'assistant.reset': { es: 'Nueva charla', en: 'New chat' },
  'assistant.close': { es: 'Cerrar asistente', en: 'Close assistant' },
  'assistant.backToChat': { es: 'Volver al chat', en: 'Back to chat' },
  'assistant.log': { es: 'Conversación con el asistente', en: 'Conversation with the assistant' },
  'assistant.hello': {
    es: 'Hola. Preguntame lo que quieras saber sobre Joaquín: dónde trabaja, qué construyó, con qué tecnologías y hace cuánto. Busco en su portfolio y cito de dónde sale cada dato.',
    en: 'Hi. Ask me anything about Joaquín: where he works, what he has built, which technologies he uses and for how long. I search his portfolio and cite where each fact comes from.',
  },
  'assistant.try': { es: 'Probá con', en: 'Try' },
  'assistant.s1': { es: '¿Qué hace hoy en Crowe?', en: 'What does he do at Crowe?' },
  'assistant.s2': { es: '¿Qué experiencia tiene con RAG y agentes?', en: 'What experience does he have with RAG and agents?' },
  'assistant.s3': { es: '¿Cuánta experiencia tiene con .NET?', en: 'How much experience does he have with .NET?' },
  'assistant.s4': { es: '¿Qué proyectos hizo con FastAPI?', en: 'Which projects did he build with FastAPI?' },
  'assistant.you': { es: 'Vos', en: 'You' },
  'assistant.bot': { es: 'Asistente', en: 'Assistant' },
  'assistant.posting': { es: 'Descripción del puesto', en: 'Job description' },
  'assistant.thinking': { es: 'Leyendo tu pregunta…', en: 'Reading your question…' },
  'assistant.sources': { es: 'Fuentes', en: 'Sources' },
  'assistant.input': { es: 'Tu pregunta', en: 'Your question' },
  'assistant.placeholder': { es: 'Escribí tu pregunta…', en: 'Type your question…' },
  'assistant.placeholder.fit': {
    es: 'Pegá la descripción del puesto: requisitos, stack, seniority…',
    en: 'Paste the job description: requirements, stack, seniority…',
  },
  'assistant.send': { es: 'Enviar', en: 'Send' },
  'assistant.send.fit': { es: 'Analizar', en: 'Analyze' },
  'assistant.stop': { es: 'Detener', en: 'Stop' },
  'assistant.modes': { es: 'Modo del asistente', en: 'Assistant mode' },
  'assistant.mode.chat': { es: 'Preguntar', en: 'Ask' },
  'assistant.mode.fit': { es: 'Analizar un puesto', en: 'Check a role' },
  'assistant.disclaimer': {
    es: 'Respuestas generadas con IA a partir del contenido de este sitio; pueden tener errores. Las preguntas se guardan de forma anónima para mejorar el asistente.',
    en: 'AI-generated answers based on this site’s content; they may contain mistakes. Questions are stored anonymously to improve the assistant.',
  },

  // Agent steps (live trace)
  'assistant.step.understand': { es: 'Entendiendo la pregunta', en: 'Understanding the question' },
  'assistant.step.cache': { es: 'Revisando respuestas recientes', en: 'Checking recent answers' },
  'assistant.step.search_portfolio': { es: 'Buscando', en: 'Searching' },
  'assistant.step.technology_usage': { es: 'Consultando datos de', en: 'Querying data for' },
  'assistant.step.list_projects': { es: 'Listando proyectos', en: 'Listing projects' },
  'assistant.step.career_timeline': { es: 'Armando la trayectoria', en: 'Building the timeline' },
  'assistant.step.github_activity': { es: 'Revisando GitHub', en: 'Checking GitHub' },
  'assistant.step.report_missing_info': { es: 'Anotando un dato que falta', en: 'Noting missing information' },
  'assistant.step.extract_requirements': { es: 'Extrayendo requisitos', en: 'Extracting requirements' },
  'assistant.step.gather_evidence': { es: 'Juntando evidencia', en: 'Gathering evidence' },
  'assistant.step.assess_fit': { es: 'Evaluando requisito por requisito', en: 'Assessing each requirement' },
  'assistant.step.verify': { es: 'Verificando la respuesta', en: 'Checking the answer' },
  'assistant.step.compose': { es: 'Pensando el próximo paso…', en: 'Working out the next step…' },
  'assistant.trace.live': { es: 'Pasos del agente', en: 'Agent steps' },
  'assistant.trace.step': { es: 'paso', en: 'step' },
  'assistant.trace.steps': { es: 'pasos', en: 'steps' },
  'assistant.trace.cached': { es: 'respuesta reciente', en: 'recent answer' },

  // Job fit
  'assistant.fit.title': { es: 'Análisis de encaje con el puesto', en: 'Role fit analysis' },
  'assistant.fit.role': { es: 'Puesto', en: 'Role' },
  'assistant.fit.meets': { es: 'Cumple', en: 'Meets' },
  'assistant.fit.partial': { es: 'Parcial', en: 'Partial' },
  'assistant.fit.gap': { es: 'Sin evidencia', en: 'No evidence' },
  'assistant.fit.must': { es: 'Excluyente', en: 'Required' },
  'assistant.fit.nice': { es: 'Deseable', en: 'Nice to have' },
  'assistant.fit.strengths': { es: 'Fortalezas', en: 'Strengths' },
  'assistant.fit.gaps': { es: 'A tener en cuenta', en: 'Watch-outs' },
  'assistant.fit.min': { es: 'Pegá al menos 80 caracteres.', en: 'Paste at least 80 characters.' },
  'assistant.fit.ctaLabel': { es: '¿Estás contratando?', en: 'Hiring?' },
  'assistant.fit.cta': {
    es: 'Pegá una búsqueda y te muestro, requisito por requisito, cómo encaja Joaquín, con evidencia.',
    en: 'Paste a job posting and I’ll show, requirement by requirement, how Joaquín fits, with evidence.',
  },

  'assistant.error.rate_limited': {
    es: 'Llegaste al límite de preguntas por ahora. Probá de nuevo en un rato o escribile directamente a Joaquín.',
    en: 'You have reached the question limit for now. Try again later or email Joaquín directly.',
  },
  'assistant.error.quota_exceeded': {
    es: 'El asistente usó todo su cupo gratuito de hoy. Volvé mañana o escribile directamente a Joaquín.',
    en: 'The assistant has used up today’s free quota. Come back tomorrow or email Joaquín directly.',
  },
  'assistant.error.network': {
    es: 'No pude conectarme. Revisá tu conexión y probá de nuevo.',
    en: 'I could not connect. Check your connection and try again.',
  },
  'assistant.error.unavailable': {
    es: 'El asistente no está disponible en este momento. Probá de nuevo en unos minutos.',
    en: 'The assistant is unavailable right now. Try again in a few minutes.',
  },
  'assistant.error.bad_request': {
    es: 'No pude procesar ese mensaje. Probá reformularlo.',
    en: 'I could not process that message. Try rephrasing it.',
  },
  'assistant.retry': { es: 'Reintentar', en: 'Retry' },
  'assistant.how.title': { es: 'Cómo funciona', en: 'How it works' },
  'assistant.how.1.name': { es: 'Entender', en: 'Understand' },
  'assistant.how.1.text': {
    es: 'Un modelo liviano reescribe tu mensaje para que se entienda solo (resuelve un «¿y ahí?»), detecta el idioma y decide si es una pregunta o un puesto a analizar.',
    en: 'A lightweight model rewrites your message so it stands on its own (it resolves an “and there?”), detects the language and decides whether it is a question or a role to analyze.',
  },
  'assistant.how.2.name': { es: 'Herramientas', en: 'Tools' },
  'assistant.how.2.text': {
    es: 'Un agente elige qué consultar: texto del sitio, datos estructurados en SQL para duraciones y listas exactas, o actividad pública en GitHub. Podés ver cada paso.',
    en: 'An agent chooses what to query: the site’s text, structured SQL data for exact durations and lists, or public GitHub activity. You can see every step.',
  },
  'assistant.how.3.name': { es: 'Búsqueda híbrida', en: 'Hybrid search' },
  'assistant.how.3.text': {
    es: 'Combina significado (vectores) y palabras clave, fusiona ambos rankings y un modelo reordena los candidatos según cuánto sirven para tu pregunta.',
    en: 'It combines meaning (vectors) and keywords, fuses both rankings, and a model reorders the candidates by how useful they are for your question.',
  },
  'assistant.how.4.name': { es: 'Verificación', en: 'Verification' },
  'assistant.how.4.text': {
    es: 'Antes de mostrarla, cada nombre, sigla y año de la respuesta se contrasta con la evidencia. Lo que no tiene respaldo se corrige.',
    en: 'Before it is shown, every name, acronym and year in the answer is checked against the evidence. Anything unsupported is corrected.',
  },
  'assistant.how.5.name': { es: 'Citas', en: 'Citations' },
  'assistant.how.5.text': {
    es: 'Cada dato lleva su fuente numerada. Las preguntas que se repiten salen de una caché semántica, más rápido y sin gastar cupo.',
    en: 'Every fact carries a numbered source. Repeated questions come from a semantic cache, faster and without using quota.',
  },
  'assistant.how.source': { es: 'Fuente', en: 'Source' },
  'assistant.how.sourceText': {
    es: 'Solo el contenido de este sitio: perfil, experiencia, proyectos, stack y formación, más sus repositorios públicos.',
    en: 'Only this site’s content: profile, experience, projects, stack and education, plus his public repositories.',
  },
  'assistant.how.quality': { es: 'Calidad', en: 'Quality' },
  'assistant.how.qualityText': {
    es: 'Un set de preguntas de referencia se evalúa automáticamente en cada cambio, y cada semana se revisan las preguntas que no tuvieron buena respuesta.',
    en: 'A reference set of questions is evaluated automatically on every change, and each week the questions without a good answer are reviewed.',
  },

  // Contact
  'contact.title': { es: 'Trabajemos juntos', en: "Let's work together" },
  'contact.lead': {
    es: '¿Tenés un proyecto en mente o una oportunidad? Escribime, respondo rápido.',
    en: 'Have a project in mind or an opportunity? Reach out, I reply quickly.',
  },
  'contact.cta': { es: 'Enviar email', en: 'Send an email' },
  'contact.channels': { es: 'Canales de contacto', en: 'Contact channels' },
  'contact.email': { es: 'Email', en: 'Email' },
  'contact.location': { es: 'Ubicación', en: 'Location' },
  'contact.copy': { es: 'Copiar', en: 'Copy' },
  'contact.copied': { es: 'Copiado', en: 'Copied' },
  'contact.copyLabel': { es: 'Copiar el email', en: 'Copy the email' },
  'contact.copiedAnnounce': { es: 'Email copiado al portapapeles', en: 'Email copied to the clipboard' },

  // Footer
  'footer.built': { es: 'Diseñado y desarrollado con Angular.', en: 'Designed and built with Angular.' },
  'footer.top': { es: 'Volver arriba', en: 'Back to top' },
};
