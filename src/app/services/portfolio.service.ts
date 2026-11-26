import { Injectable } from '@angular/core';
import {
  Course,
  EducationItem,
  ExperienceItem,
  Project,
  SkillGroup,
  Technology,
  TrajectoryTrack,
} from '../interfaces/models';

/**
 * Technology catalog. `satisfies` keeps literal keys so they can be
 * referenced safely (e.g. TECH.python) and type-checked.
 */
const TECH = {
  python: { name: 'python', label: 'Python', icon: 'assets/icons/python.svg' },
  typescript: { name: 'typescript', label: 'TypeScript', icon: 'assets/icons/ts.svg' },
  javascript: { name: 'javascript', label: 'JavaScript', icon: 'assets/icons/js.svg' },
  csharp: { name: 'csharp', label: 'C#', icon: 'assets/icons/csharp.svg' },
  java: { name: 'java', label: 'Java', icon: 'assets/icons/java.svg' },
  sql: { name: 'sql', label: 'SQL', bi: 'bi-database' },
  php: { name: 'php', label: 'PHP', icon: 'assets/icons/php.svg' },
  html: { name: 'html', label: 'HTML', icon: 'assets/icons/html.svg' },
  css: { name: 'css', label: 'CSS', icon: 'assets/icons/css.svg' },

  dotnet: { name: 'dotnet', label: '.NET', icon: 'assets/icons/.NET.svg' },
  aspnet: { name: 'aspnet', label: 'ASP.NET Core', icon: 'assets/icons/.NET.svg' },
  entityframework: { name: 'entityframework', label: 'Entity Framework', bi: 'bi-database-gear' },
  node: { name: 'node', label: 'Node.js', icon: 'assets/icons/node.svg' },
  express: { name: 'express', label: 'Express', icon: 'assets/icons/expressjs.svg' },
  angular: { name: 'angular', label: 'Angular', icon: 'assets/icons/angular.svg' },
  bootstrap: { name: 'bootstrap', label: 'Bootstrap', icon: 'assets/icons/bootstrap.svg' },
  react: { name: 'react', label: 'React', icon: 'assets/icons/react.svg' },
  nextjs: { name: 'nextjs', label: 'Next.js', icon: 'assets/icons/nextjs.svg' },

  vercelai: { name: 'vercelai', label: 'Vercel AI SDK', icon: 'assets/icons/vercel.svg' },
  openai: { name: 'openai', label: 'OpenAI', bi: 'bi-asterisk' },
  anthropic: { name: 'anthropic', label: 'Anthropic', icon: 'assets/icons/anthropic.svg' },
  ollama: { name: 'ollama', label: 'Ollama', icon: 'assets/icons/ollama.svg' },
  n8n: { name: 'n8n', label: 'n8n', icon: 'assets/icons/n8n.svg' },
  llm: { name: 'llm', label: 'LLMs / RAG', bi: 'bi-cpu' },
  vector: { name: 'vector', label: 'Vector Search', bi: 'bi-search' },
  mcp: { name: 'mcp', label: 'MCP', bi: 'bi-plug' },
  langchain: { name: 'langchain', label: 'LangChain', icon: 'assets/icons/langchain.svg' },
  langgraph: { name: 'langgraph', label: 'LangGraph', icon: 'assets/icons/langgraph.svg' },
  fastapi: { name: 'fastapi', label: 'FastAPI', icon: 'assets/icons/fastapi.svg' },
  pydantic: { name: 'pydantic', label: 'Pydantic', icon: 'assets/icons/pydantic.svg' },
  playwright: { name: 'playwright', label: 'Playwright', icon: 'assets/icons/playwright.svg' },
  docker: { name: 'docker', label: 'Docker', icon: 'assets/icons/docker.svg' },
  ubuntu: { name: 'ubuntu', label: 'Ubuntu Server', icon: 'assets/icons/ubuntu.svg' },
  sqlalchemy: { name: 'sqlalchemy', label: 'SQLAlchemy', icon: 'assets/icons/sqlalchemy.svg' },
  htmx: { name: 'htmx', label: 'HTMX', icon: 'assets/icons/htmx.svg' },
  claude: { name: 'claude', label: 'Claude', icon: 'assets/icons/anthropic.svg' },
  powerautomate: { name: 'powerautomate', label: 'Power Automate', bi: 'bi-lightning-charge' },
  markitdown: { name: 'markitdown', label: 'MarkItDown', bi: 'bi-filetype-md' },
  pandas: { name: 'pandas', label: 'Pandas', icon: 'assets/icons/pandas.png' },
  numpy: { name: 'numpy', label: 'NumPy', icon: 'assets/icons/numpy.svg' },
  matplotlib: { name: 'matplotlib', label: 'Matplotlib', bi: 'bi-graph-up' },
  seaborn: { name: 'seaborn', label: 'Seaborn', bi: 'bi-bar-chart-line' },
  sklearn: { name: 'sklearn', label: 'scikit-learn', icon: 'assets/icons/scikitlearn.svg' },
  neat: { name: 'neat', label: 'NEAT', bi: 'bi-diagram-2' },
  pygame: { name: 'pygame', label: 'PyGame', bi: 'bi-controller' },

  postgres: { name: 'postgres', label: 'PostgreSQL', icon: 'assets/icons/postgresql.svg' },
  mysql: { name: 'mysql', label: 'MySQL', icon: 'assets/icons/mysql.svg' },
  sqlserver: { name: 'sqlserver', label: 'SQL Server', icon: 'assets/icons/sqlserver.svg' },
  mongodb: { name: 'mongodb', label: 'MongoDB', icon: 'assets/icons/mongodb.svg' },
  mikroorm: { name: 'mikroorm', label: 'MikroORM', icon: 'assets/icons/mikroorm.svg' },

  git: { name: 'git', label: 'Git', icon: 'assets/icons/git.svg' },
  github: { name: 'github', label: 'GitHub', icon: 'assets/icons/github.svg' },
  googlemaps: { name: 'googlemaps', label: 'Google Maps API', icon: 'assets/icons/googlemaps.png' },
} satisfies Record<string, Technology>;

@Injectable({ providedIn: 'root' })
export class PortfolioService {
  private readonly skillGroups: SkillGroup[] = [
    {
      title: { es: 'Lenguajes', en: 'Languages' },
      technologies: [TECH.python, TECH.typescript, TECH.javascript, TECH.csharp, TECH.java, TECH.sql],
    },
    {
      title: { es: 'IA & LLMs', en: 'AI & LLMs' },
      technologies: [
        TECH.langchain,
        TECH.langgraph,
        TECH.vercelai,
        TECH.openai,
        TECH.anthropic,
        TECH.ollama,
        TECH.llm,
        TECH.vector,
        TECH.n8n,
      ],
    },
    {
      title: { es: 'Datos & Análisis', en: 'Data & Analytics' },
      technologies: [TECH.pandas, TECH.numpy, TECH.matplotlib, TECH.seaborn, TECH.sklearn],
    },
    {
      title: { es: 'Backend & Frameworks', en: 'Backend & Frameworks' },
      technologies: [
        TECH.fastapi,
        TECH.pydantic,
        TECH.aspnet,
        TECH.entityframework,
        TECH.node,
        TECH.express,
        TECH.angular,
        TECH.bootstrap,
      ],
    },
    {
      title: { es: 'Bases de datos', en: 'Databases' },
      technologies: [TECH.postgres, TECH.mysql, TECH.sqlserver, TECH.mikroorm],
    },
    {
      title: { es: 'Herramientas', en: 'Tools' },
      technologies: [TECH.git, TECH.github, TECH.docker, TECH.ubuntu],
    },
  ];

  private readonly experience: ExperienceItem[] = [
    {
      id: 'crowe',
      role: { es: 'Analista Semi Senior en IA y Automatizaciones', en: 'Semi-Senior AI & Automation Analyst' },
      company: 'Crowe',
      logo: { src: 'assets/logos/crowe-reversed.svg', width: 113, height: 32 },
      period: { es: 'Oct 2026 – Actualidad', en: 'Oct 2026 – Present' },
      location: { es: 'Rosario · Híbrido', en: 'Rosario · Hybrid' },
      summary: {
        es: 'Desarrollo automatizaciones, herramientas internas e infraestructura de IA para las distintas áreas de la firma, y soy referente técnico en la adopción de IA.',
        en: 'I build automations, internal tools and AI infrastructure for the firm’s business areas, and act as a technical lead for AI adoption.',
      },
      highlights: {
        es: [
          'Desarrollo automatizaciones end-to-end para áreas de negocio como Payroll, Tax, Pymes, Auditoría Interna y Deployment, reduciendo tareas manuales y repetitivas.',
          'Refactorizo y optimizo flujos existentes, migrando procesos de Power Automate a scripts en Python versionados, testeables y más fáciles de mantener.',
          'Diseño la arquitectura de un portal de automatizaciones: una aplicación web con API propia que orquesta agentes de ejecución distribuidos en servidores internos, que corren los scripts bajo demanda y reportan los resultados al portal.',
          'Diseño una capa de acceso seguro a información confidencial, expuesta vía API, para que las herramientas internas desarrolladas con IA accedan solo a lo que necesitan.',
          'Gestiono el versionado de código de la organización en GitHub, con foco en code review, documentación de pull requests y automatización con CI/CD.',
          'Coordino la integración de soluciones de IA con partners tecnológicos: participo en la planificación de iniciativas, acompaño los programas de capacitación en Claude y asisto a los equipos en el desarrollo de aplicaciones y skills.',
        ],
        en: [
          'Build end-to-end automations for business areas such as Payroll, Tax, SMEs, Internal Audit and Deployment, cutting manual, repetitive work.',
          'Refactor and optimize existing flows, migrating Power Automate processes to versioned, testable and easier-to-maintain Python scripts.',
          'Design the architecture of an automation portal: a web app with its own API that orchestrates execution agents distributed across internal servers, which run scripts on demand and report results back to the portal.',
          'Design a secure access layer for confidential information, exposed via API, so internal tools built with AI access only what they need.',
          'Manage the organization’s source control on GitHub, focusing on code review, pull request documentation and CI/CD automation.',
          'Coordinate the integration of AI solutions with technology partners: take part in initiative planning, support Claude training programs and help teams build applications and skills.',
        ],
      },
      technologies: [
        TECH.python,
        TECH.fastapi,
        TECH.postgres,
        TECH.playwright,
        TECH.react,
        TECH.typescript,
        TECH.docker,
        TECH.powerautomate,
        TECH.claude,
        TECH.mcp,
        TECH.git,
        TECH.github,
      ],
    },
    {
      id: 'efisat',
      role: { es: 'Desarrollador de Software', en: 'Software Developer' },
      company: 'EFISAT',
      logo: { src: 'assets/logos/efisat.svg', width: 158, height: 27 },
      period: { es: 'Abr 2025 – Oct 2026', en: 'Apr 2025 – Oct 2026' },
      location: { es: 'Rosario, Argentina', en: 'Rosario, Argentina' },
      summary: {
        es: 'Automatización, agentes de IA y desarrollo de asistentes virtuales.',
        en: 'Automation, AI agents and virtual assistant development.',
      },
      highlights: {
        es: [
          'Implementé workflows con agentes de IA para consulta y generación dinámica de SQL sobre bases de datos empresariales.',
          'Desarrollé servidores MCP con herramientas personalizadas para integrar los agentes de forma flexible.',
          'Construí motores de búsqueda vectorial y RAG sobre documentación técnica.',
          'Desarrollé APIs en Python y .NET que complementan las funcionalidades de los agentes y su integración web.',
          'Implementé pipelines de CI/CD.',
        ],
        en: [
          'Implemented AI-agent workflows for querying and dynamically generating SQL over enterprise databases.',
          'Built MCP servers with custom tools for flexible agent integration.',
          'Built vector search engines and RAG over technical documentation.',
          'Developed Python and .NET APIs that extend the agents’ capabilities and their web integration.',
          'Implemented CI/CD pipelines.',
        ],
      },
      technologies: [
        TECH.python,
        TECH.dotnet,
        TECH.csharp,
        TECH.llm,
        TECH.mcp,
        TECH.vector,
        TECH.postgres,
        TECH.mysql,
        TECH.vercelai,
        TECH.n8n,
        TECH.typescript,
        TECH.nextjs,
        TECH.react,
        TECH.docker,
      ],
    },
    {
      id: 'freelance-abud',
      role: { es: 'Desarrollador Frontend & Full-Stack', en: 'Frontend & Full-Stack Developer' },
      company: 'Proyectos a medida (colaboración con Ing. S. E. Abud)',
      logo: { src: 'assets/logos/tlon-script-light.svg', width: 120, height: 120, alt: 'Tlön Script' },
      period: { es: '2021 – 2023', en: '2021 – 2023' },
      location: { es: 'Remoto', en: 'Remote' },
      summary: {
        es: 'Desarrollo de aplicaciones web a medida para distintos clientes.',
        en: 'Custom web application development for various clients.',
      },
      highlights: {
        es: [
          'App web de administración inmobiliaria con paneles multi-rol (inquilinos, propietarios, administradores), notificaciones automatizadas y gestión documental.',
          'Sistema web de gestión de tokens virtuales para un ecosistema cerrado, con roles de administrador y usuario (generación, supervisión y transferencia de unidades de valor).',
          'Plataforma de gestión municipal con mensajería interna, administración de perfiles por rol e informes de gestión.',
        ],
        en: [
          'Real-estate management web app with multi-role panels (tenants, owners, administrators), automated notifications and document management.',
          'Virtual token management system for a closed ecosystem, with administrator and user roles (issuance, supervision and transfer of value units).',
          'Municipal management platform with internal messaging, per-role profile administration and management reports.',
        ],
      },
      technologies: [TECH.php, TECH.mysql, TECH.javascript, TECH.html, TECH.css, TECH.bootstrap],
    },
  ];

  private readonly education: EducationItem[] = [
    {
      id: 'ugr-ds',
      degree: { es: 'Ciclo de Licenciatura en Ciencia de Datos', en: 'Data Science degree' },
      institution: 'Universidad del Gran Rosario (UGR)',
      period: { es: '2026 – Actualidad', en: '2026 – Present' },
      status: { es: 'En curso', en: 'In progress' },
    },
    {
      id: 'utn-aus',
      degree: { es: 'Analista Universitario de Sistemas', en: 'University Systems Analyst' },
      institution: 'Universidad Tecnológica Nacional (UTN FRRo) — Rosario',
      period: { es: '2019 – 2024', en: '2019 – 2024' },
      status: { es: 'Graduado', en: 'Graduated' },
    },
    {
      id: 'physics',
      degree: { es: 'Licenciatura en Física', en: 'Physics degree' },
      institution: 'Universidad Nacional de Rosario (UNR FCEIA)',
      period: { es: '2014 – 2018', en: '2014 – 2018' },
      status: { es: 'Incompleta', en: 'Incomplete' },
      detail: {
        es: 'Base sólida en matemática, física y pensamiento analítico.',
        en: 'Strong foundation in mathematics, physics and analytical thinking.',
      },
    },
    {
      id: 'english',
      degree: { es: 'Secundario especializado en inglés', en: 'Secondary school specialized in English' },
      institution: 'Cultura Inglesa — Venado Tuerto',
      period: { es: '2013', en: '2013' },
      detail: {
        es: 'Formación bilingüe; nivel de inglés avanzado.',
        en: 'Bilingual education; advanced English level.',
      },
    },
  ];

  private readonly courses: Course[] = [
    {
      id: 'mcp-advanced',
      title: { es: 'Model Context Protocol: Advanced Topics', en: 'Model Context Protocol: Advanced Topics' },
      issuer: 'Anthropic',
      date: { es: 'Ago 2026', en: 'Aug 2026' },
      skills: ['MCP'],
      credentialUrl: 'https://verify.skilljar.com/c/5q2kgk6gsk5x',
    },
    {
      id: 'mcp-intro',
      title: { es: 'Introduction to Model Context Protocol', en: 'Introduction to Model Context Protocol' },
      issuer: 'Anthropic',
      date: { es: 'Ago 2026', en: 'Aug 2026' },
      skills: ['MCP', 'Claude'],
      credentialUrl: 'https://verify.skilljar.com/c/7qxvvr4t4vfa',
    },
    {
      id: 'ticmas-python',
      title: { es: 'Procesamiento de datos con Python', en: 'Data processing with Python' },
      issuer: 'Ticmas',
      date: { es: 'Oct 2023', en: 'Oct 2023' },
      skills: ['Python'],
    },
    {
      id: 'ticmas-frontend',
      title: { es: 'Primeros pasos del desarrollo frontend', en: 'First steps in frontend development' },
      issuer: 'Ticmas',
      date: { es: 'Feb 2023', en: 'Feb 2023' },
      skills: ['JavaScript', 'CSS'],
    },
  ];

  private readonly projects: Project[] = [
    {
      id: 'automation-portal',
      context: 'work',
      featured: true,
      title: { es: 'Portal de automatizaciones', en: 'Automation portal' },
      role: { es: 'Arquitecto y desarrollador full-stack', en: 'Architect & full-stack developer' },
      summary: {
        es: 'Plataforma web para lanzar, seguir y administrar automatizaciones RPA desde un solo lugar, con agentes que ejecutan los bots en servidores internos y devuelven los resultados en vivo.',
        en: 'A web platform to launch, track and manage RPA automations in one place, with agents that run the bots on internal servers and report results back live.',
      },
      highlights: {
        es: [
          'API REST asíncrona en FastAPI, organizada como monolito modular, con PostgreSQL y almacenamiento compatible con S3.',
          'Agentes worker que toman trabajos por long-polling y ejecutan bots de Playwright como subprocesos, con un contrato JSON que reporta el progreso paso a paso.',
          'SPA en React y TypeScript con tipos generados desde OpenAPI, seguimiento en vivo de cada ejecución y tableros de People Analytics.',
          'Multi-tenant con roles, credenciales cifradas en reposo y auditoría de acciones sensibles.',
          'Entorno completo con Docker Compose y modo simulado de los bots para probar todos los casos sin depender de sistemas externos.',
        ],
        en: [
          'Async REST API in FastAPI, structured as a modular monolith, with PostgreSQL and S3-compatible storage.',
          'Worker agents that pick up jobs via long-polling and run Playwright bots as subprocesses, with a JSON contract that reports progress step by step.',
          'React and TypeScript SPA with types generated from OpenAPI, live tracking of every run and People Analytics dashboards.',
          'Multi-tenant with roles, credentials encrypted at rest and auditing of sensitive actions.',
          'Full environment on Docker Compose plus a simulated bot mode to cover every case without depending on external systems.',
        ],
      },
      image: 'assets/images/portal-automatizaciones.png',
      imageFocus: 'center 80%',
      technologies: [
        TECH.python,
        TECH.fastapi,
        TECH.pydantic,
        TECH.postgres,
        TECH.playwright,
        TECH.react,
        TECH.typescript,
        TECH.docker,
      ],
    },
    {
      id: 'secure-vault',
      context: 'work',
      featured: true,
      title: { es: 'Bóveda de credenciales', en: 'Credentials vault' },
      role: { es: 'Arquitecto y desarrollador backend', en: 'Backend architect & developer' },
      summary: {
        es: 'Bóveda interna que centraliza datos confidenciales y credenciales, con un backoffice para administrarlos y una API para que las herramientas internas accedan solo a lo que tienen autorizado.',
        en: 'An internal vault that centralizes confidential data and credentials, with a back office to manage them and an API so internal tools reach only what they are authorized to.',
      },
      highlights: {
        es: [
          'Monolito en FastAPI con backoffice SSR (Jinja2 + HTMX) y API REST de solo lectura, empaquetado en Docker.',
          'Credenciales cifradas en reposo con Fernet, API keys por aplicación guardadas solo como hash, ACL explícita, rate limiting y respuestas que no permiten enumerar recursos.',
          'Login OIDC con Google Workspace, roles con alcance por área y auditoría append-only protegida con triggers de PostgreSQL.',
          'Importador de Excel en memoria: mapeo de columnas, normalización, validación y vista previa antes de confirmar en una sola transacción.',
          'Alta de aplicaciones pensada para no programadores: solicitud, aprobación y entrega única de la API key junto con un prompt listo para usar con Claude.',
        ],
        en: [
          'FastAPI monolith with a server-rendered back office (Jinja2 + HTMX) and a read-only REST API, packaged in Docker.',
          'Credentials encrypted at rest with Fernet, per-application API keys stored only as hashes, explicit ACLs, rate limiting and responses that prevent resource enumeration.',
          'OIDC login with Google Workspace, area-scoped roles and an append-only audit log protected by PostgreSQL triggers.',
          'In-memory Excel importer: column mapping, normalization, validation and a preview before committing in a single transaction.',
          'Application onboarding built for non-developers: request, approval and one-time delivery of the API key with a ready-to-use Claude prompt.',
        ],
      },
      technologies: [TECH.python, TECH.fastapi, TECH.postgres, TECH.sqlalchemy, TECH.htmx, TECH.docker, TECH.pydantic],
    },
    {
      id: 'efisat-ai-assistant',
      context: 'work',
      featured: true,
      title: { es: 'Asistente de IA corporativo', en: 'Corporate AI assistant' },
      role: { es: 'Desarrollador IA', en: 'AI Developer' },
      summary: {
        es: 'Plataforma de chat tipo ChatGPT para uso interno de la empresa, capaz de operar con distintos motores de IA, construida con el AI SDK de Vercel.',
        en: 'A ChatGPT-style chat platform for internal company use, able to run on different AI engines, built with the Vercel AI SDK.',
      },
      highlights: {
        es: [
          'Interfaz conversacional con streaming de respuestas y soporte multi-modelo.',
          'Capa de abstracción para alternar entre proveedores de LLM según la necesidad.',
          'Integración con servicios internos y manejo de contexto de la conversación.',
        ],
        en: [
          'Conversational UI with response streaming and multi-model support.',
          'Abstraction layer to switch between LLM providers as needed.',
          'Integration with internal services and conversation context handling.',
        ],
      },
      technologies: [TECH.vercelai, TECH.nextjs, TECH.react, TECH.typescript, TECH.llm],
    },
    {
      id: 'efisat-n8n',
      context: 'work',
      featured: true,
      title: { es: 'Automatización de procesos con n8n & IA', en: 'Process automation with n8n & AI' },
      role: { es: 'Desarrollador / Automatización', en: 'Developer / Automation' },
      summary: {
        es: 'Diseño e implementación de automatizaciones en n8n que combinan IA con las APIs de la empresa para resolver procesos reales del negocio.',
        en: 'Design and implementation of n8n automations combining AI with the company APIs to solve real business processes.',
      },
      highlights: {
        es: [
          'Chatbot de Telegram que guía a empleados para completar procesos y orquesta tools contra las APIs internas.',
          'Reingeniería de un workflow de correo: categoriza el mensaje, procesa cuerpo y adjuntos y responde automáticamente.',
          'Extracción de texto, tablas e imágenes de los adjuntos para alimentar al LLM que genera la respuesta.',
        ],
        en: [
          'Telegram chatbot that guides employees through processes and orchestrates tools against internal APIs.',
          'Re-engineered an email workflow: categorizes the message, processes body and attachments and replies automatically.',
          'Extracts text, tables and images from attachments to feed the LLM that drafts the response.',
        ],
      },
      technologies: [TECH.n8n, TECH.llm, TECH.python, TECH.markitdown],
    },
    {
      id: 'efisat-rag',
      context: 'work',
      featured: true,
      title: { es: 'Asistentes RAG y analítica conversacional', en: 'RAG assistants & conversational analytics' },
      role: { es: 'Desarrollador IA / Datos', en: 'AI / Data Developer' },
      summary: {
        es: 'Workflows de IA que responden consultas combinando búsqueda vectorial sobre documentación y acceso a datos, adaptándose al cliente que accede.',
        en: 'AI workflows that answer queries by combining vector search over documentation and data access, adapting to the client that connects.',
      },
      highlights: {
        es: [
          'Búsqueda vectorial sobre manuales, con acceso segmentado según el cliente.',
          'Flujo de consultas a base de datos que genera estadísticas y gráficos para responder al usuario.',
          'API en Python con MarkItDown y otras librerías para extraer texto e imágenes de documentos de forma óptima para el LLM.',
        ],
        en: [
          'Vector search over manuals, with access segmented per client.',
          'A database-query flow that generates statistics and charts to answer the user.',
          'A Python API using MarkItDown and other libraries to optimally extract text and images from documents for the LLM.',
        ],
      },
      technologies: [TECH.llm, TECH.vector, TECH.python, TECH.markitdown, TECH.n8n],
    },
    {
      id: 'efisat-platform',
      context: 'work',
      title: { es: 'Plataforma de gestión de procesos', en: 'Process management platform' },
      role: { es: 'Desarrollador Backend', en: 'Backend Developer' },
      summary: {
        es: 'Trabajo continuo sobre el producto principal de la empresa: API, PWA y bibliotecas compartidas en el ecosistema .NET.',
        en: 'Ongoing work on the company core product: API, PWA and shared libraries within the .NET ecosystem.',
      },
      highlights: {
        es: [
          'Nuevos endpoints, funciones y stored procedures en MySQL y PostgreSQL.',
          'Diagramador de tareas y reingeniería del exportador/importador de procesos.',
          'Resolución de bugs históricos y mejoras de mantenibilidad.',
        ],
        en: [
          'New endpoints, functions and stored procedures in MySQL and PostgreSQL.',
          'Task diagrammer and re-engineering of the process import/export tool.',
          'Fixed long-standing bugs and improved maintainability.',
        ],
      },
      technologies: [TECH.csharp, TECH.dotnet, TECH.postgres, TECH.mysql, TECH.angular],
    },
    {
      id: 'real-estate',
      context: 'freelance',
      image: 'assets/images/inmobiliaria.png',
      title: { es: 'Administración inmobiliaria', en: 'Real-estate management' },
      role: { es: 'Frontend & Full-Stack', en: 'Frontend & Full-Stack' },
      summary: {
        es: 'Aplicación web para administrar propiedades y alquileres, con paneles diferenciados para inquilinos, propietarios y administradores.',
        en: 'A web app to manage properties and rentals, with dedicated panels for tenants, owners and administrators.',
      },
      highlights: {
        es: [
          'Paneles multi-rol con permisos diferenciados.',
          'Notificaciones automáticas de pagos vencidos y mensajes.',
          'Gestión documental y carga/validación de comprobantes de pago.',
        ],
        en: [
          'Multi-role panels with differentiated permissions.',
          'Automatic notifications for overdue payments and messages.',
          'Document management and upload/validation of payment receipts.',
        ],
      },
      technologies: [TECH.php, TECH.mysql, TECH.javascript, TECH.html, TECH.css, TECH.bootstrap],
    },
    {
      id: 'tokens',
      context: 'freelance',
      image: 'assets/images/tokens.png',
      title: { es: 'Sistema de gestión de tokens', en: 'Token management system' },
      role: { es: 'Full-Stack', en: 'Full-Stack' },
      summary: {
        es: 'Sistema web de tokens virtuales para un ecosistema cerrado, usado para asignar, transferir y acumular unidades de valor entre usuarios de una empresa.',
        en: 'A web system of virtual tokens for a closed ecosystem, used to assign, transfer and accumulate units of value among a company’s users.',
      },
      highlights: {
        es: [
          'Roles de administrador y usuario con paneles diferenciados.',
          'Creación de tipos de token, generación y supervisión de la circulación.',
          'Transferencia y recepción de tokens entre usuarios.',
        ],
        en: [
          'Administrator and user roles with dedicated panels.',
          'Creation of token types, issuance and supervision of circulation.',
          'Transfer and reception of tokens between users.',
        ],
      },
      technologies: [TECH.php, TECH.mysql, TECH.javascript, TECH.html, TECH.css, TECH.bootstrap],
    },
    {
      id: 'municipal',
      context: 'freelance',
      image: 'assets/images/comuni.png',
      title: { es: 'Sistema de gestión municipal', en: 'Municipal management system' },
      role: { es: 'Full-Stack', en: 'Full-Stack' },
      summary: {
        es: 'Plataforma de comunicación y gestión de tareas para una jerarquía municipal, con mensajería interna e informes de gestión por rol.',
        en: 'A communication and task-management platform for a municipal hierarchy, with internal messaging and per-role management reports.',
      },
      highlights: {
        es: [
          'Roles jerárquicos: empleado, director, secretario y ejecutivo.',
          'Mensajería interna con seguimiento de lectura y búsqueda.',
          'Administración de usuarios e informes de gestión.',
        ],
        en: [
          'Hierarchical roles: employee, director, secretary and executive.',
          'Internal messaging with read tracking and search.',
          'User administration and management reports.',
        ],
      },
      technologies: [TECH.php, TECH.mysql, TECH.javascript, TECH.html, TECH.css, TECH.bootstrap],
    },
    {
      id: 'genetic-agents',
      context: 'academic',
      featured: true,
      image: 'assets/images/paper.png',
      title: { es: 'Agentes de IA para videojuegos arcade', en: 'AI agents for arcade games' },
      role: { es: 'Investigador y desarrollador', en: 'Researcher & developer' },
      summary: {
        es: 'Algoritmos genéticos y aprendizaje automático (NEAT) para entrenar agentes autónomos que aprenden a jugar videojuegos arcade.',
        en: 'Genetic algorithms and machine learning (NEAT) to train autonomous agents that learn to play arcade games.',
      },
      highlights: {
        es: [
          'Evolución de redes neuronales con NEAT para que el agente aprenda por sí mismo.',
          'Presentado en el congreso CoNaIISI 2023.',
          'Distinguido como el mejor proyecto en la categoría de estudiantes.',
        ],
        en: [
          'Neural-network evolution with NEAT so the agent learns on its own.',
          'Presented at the CoNaIISI 2023 conference.',
          'Awarded best project in the student category.',
        ],
      },
      technologies: [TECH.python, TECH.neat, TECH.pygame, TECH.pandas],
      links: [
        { label: { es: 'Demo', en: 'Demo' }, url: 'https://www.youtube.com/embed/0kaCRvTS7pk', icon: 'bi-play-circle' },
        { label: { es: 'Paper', en: 'Paper' }, url: 'https://drive.google.com/file/d/1_jUFnnkpLlqgOzBGHJjQl9cZzdV61M-1/view', icon: 'bi-file-earmark-text' },
        { label: { es: 'Código', en: 'Code' }, url: 'https://github.com/JoaquinBetes/ProyectoAlgoritmosGeneticos', icon: 'bi-github' },
      ],
    },
    {
      id: 'tattoo-studio',
      context: 'academic',
      image: 'assets/images/tattoo.png',
      title: { es: 'Gestión de estudio de tatuajes', en: 'Tattoo studio management' },
      role: { es: 'Full-Stack', en: 'Full-Stack' },
      summary: {
        es: 'Aplicación web integral para administrar turnos, clientes, diseños, liquidaciones de sueldos e informes de ingresos de un estudio de tatuajes.',
        en: 'A full web app to manage appointments, clients, designs, payroll settlements and income reports for a tattoo studio.',
      },
      highlights: {
        es: [
          'Gestión de usuarios y roles (clientes, tatuadores, encargado) con autenticación.',
          'Liquidación automática de comisiones y gráficos de ingresos.',
          'Reglas de negocio: estados de diseños, precios, penalizaciones y notificaciones por email.',
        ],
        en: [
          'User and role management (clients, artists, manager) with authentication.',
          'Automatic commission settlement and income charts.',
          'Business rules: design states, pricing, penalties and email notifications.',
        ],
      },
      technologies: [TECH.angular, TECH.typescript, TECH.node, TECH.express, TECH.mikroorm, TECH.mysql],
      links: [
        { label: { es: 'Frontend', en: 'Frontend' }, url: 'https://github.com/JoaquinBetes/FrontendEstudioTatuaje', icon: 'bi-github' },
        { label: { es: 'Backend', en: 'Backend' }, url: 'https://github.com/JoaquinBetes/estudioTatuajes', icon: 'bi-github' },
      ],
    },
    {
      id: 'academic-management',
      context: 'academic',
      image: 'assets/images/academia.png',
      title: { es: 'Sistema de gestión académica', en: 'Academic management system' },
      role: { es: 'Full-Stack', en: 'Full-Stack' },
      summary: {
        es: 'Sistema en arquitectura de tres capas para administrar alumnos, profesores, materias y cursos, con inscripciones, notas y reportes.',
        en: 'A three-tier system to manage students, teachers, subjects and courses, with enrollment, grading and reports.',
      },
      highlights: {
        es: [
          'CRUD completo de las entidades académicas e inscripciones con control de cupos.',
          'Arquitectura en capas para separar presentación, lógica y datos.',
          'Generación de reportes en PDF con QuestPDF.',
        ],
        en: [
          'Full CRUD of academic entities and enrollment with seat control.',
          'Layered architecture separating presentation, logic and data.',
          'PDF report generation with QuestPDF.',
        ],
      },
      technologies: [TECH.csharp, TECH.dotnet, TECH.sqlserver],
      links: [
        { label: { es: 'Repositorio', en: 'Repository' }, url: 'https://github.com/JoaquinBetes/Academia', icon: 'bi-github' },
      ],
    },
    {
      id: 'ticket-sales',
      context: 'academic',
      image: 'assets/images/ventaentradas.png',
      title: { es: 'Sistema de venta de entradas', en: 'Ticket sales system' },
      role: { es: 'Full-Stack', en: 'Full-Stack' },
      summary: {
        es: 'Plataforma para gestionar la venta de entradas a shows organizados por productoras, con validación por escaneo de entradas.',
        en: 'A platform to manage ticket sales for shows run by promoters, with ticket-scan validation.',
      },
      highlights: {
        es: [
          'Compra de entradas por usuarios registrados y administración de eventos.',
          'Eventos organizados por artista, lugar, ciudad y provincia.',
          'Validación de entradas en tiempo real mediante escaneo.',
        ],
        en: [
          'Ticket purchase by registered users and event administration.',
          'Events organized by artist, venue, city and province.',
          'Real-time ticket validation via scanning.',
        ],
      },
      technologies: [TECH.java, TECH.mysql, TECH.javascript, TECH.bootstrap],
      links: [
        { label: { es: 'Repositorio', en: 'Repository' }, url: 'https://github.com/GinoBartolucci/JAVA-acceso_libre', icon: 'bi-github' },
      ],
    },
    {
      id: 'tattoo-artist-site',
      context: 'freelance',
      image: 'assets/images/tattood.png',
      title: { es: 'Web para profesional del tatuaje', en: 'Tattoo artist website' },
      role: { es: 'Frontend', en: 'Frontend' },
      summary: {
        es: 'Sitio para una tatuadora de Rosario: portafolio, información y contacto, con integración de Google Maps y Street View.',
        en: 'A website for a tattoo artist in Rosario: portfolio, info and contact, integrating Google Maps and Street View.',
      },
      highlights: {
        es: [
          'Galería de trabajos y secciones de información y servicios.',
          'Ubicación del estudio con Google Maps y vista 360° (Street View).',
          'Formulario de contacto para consultas y reservas.',
        ],
        en: [
          'Work gallery plus info and services sections.',
          'Studio location with Google Maps and 360° Street View.',
          'Contact form for inquiries and bookings.',
        ],
      },
      technologies: [TECH.html, TECH.css, TECH.javascript, TECH.googlemaps, TECH.bootstrap],
    },
    {
      id: 'portfolio',
      context: 'personal',
      image: 'assets/images/portfolio.png',
      title: { es: 'Este portfolio', en: 'This portfolio' },
      role: { es: 'Diseño & Frontend', en: 'Design & Frontend' },
      summary: {
        es: 'Portfolio personal responsive y bilingüe, con tema claro/oscuro, construido con Angular y desplegado en GitHub Pages.',
        en: 'A responsive, bilingual personal portfolio with light/dark theme, built with Angular and deployed on GitHub Pages.',
      },
      highlights: {
        es: [
          'Arquitectura modular con componentes standalone y signals.',
          'Internacionalización ES/EN y tema persistente en el navegador.',
          'Build estático optimizado para GitHub Pages.',
        ],
        en: [
          'Modular architecture with standalone components and signals.',
          'ES/EN internationalization and a theme persisted in the browser.',
          'Static build optimized for GitHub Pages.',
        ],
      },
      technologies: [TECH.angular, TECH.typescript, TECH.bootstrap, TECH.html, TECH.css],
      links: [
        { label: { es: 'Repositorio', en: 'Repository' }, url: 'https://github.com/JoaquinBetes/joaquin_betes_portfolio', icon: 'bi-github' },
      ],
    },
  ];

  /**
   * Career heatmap rows. Every filled cell is derived from a real period
   * listed in education, experience or projects; nothing is estimated.
   */
  private readonly trajectory: TrajectoryTrack[] = [
    { id: 'english', label: { es: 'Inglés', en: 'English' }, place: 'Cultura Inglesa', start: 2013, end: 2013, kind: 'study' },
    { id: 'physics', label: { es: 'Física', en: 'Physics' }, place: 'UNR', start: 2014, end: 2018, kind: 'study' },
    { id: 'utn', label: { es: 'Analista de Sistemas', en: 'Systems Analyst' }, place: 'UTN', start: 2019, end: 2024, kind: 'study' },
    { id: 'freelance', label: { es: 'Full-stack', en: 'Full-stack' }, place: 'Freelance', start: 2021, end: 2023, kind: 'work' },
    {
      id: 'neat',
      label: { es: 'Paper IA (NEAT)', en: 'AI paper (NEAT)' },
      place: 'CoNaIISI',
      start: 2023,
      end: 2023,
      kind: 'award',
      note: { es: 'Mejor proyecto estudiantil', en: 'Best student project' },
    },
    { id: 'efisat', label: { es: 'Software & IA', en: 'Software & AI' }, place: 'EFISAT', start: 2025, end: 2026, kind: 'work' },
    {
      id: 'crowe',
      label: { es: 'IA & Automatización', en: 'AI & Automation' },
      place: 'Crowe',
      start: 2026,
      end: 2026,
      kind: 'work',
      current: true,
    },
    { id: 'ugr', label: { es: 'Ciencia de Datos', en: 'Data Science' }, place: 'UGR', start: 2026, end: 2026, kind: 'study', current: true },
  ];

  getTrajectory(): TrajectoryTrack[] {
    return this.trajectory;
  }

  getSkillGroups(): SkillGroup[] {
    return this.skillGroups;
  }

  getExperience(): ExperienceItem[] {
    return this.experience;
  }

  getEducation(): EducationItem[] {
    return this.education;
  }

  getCourses(): Course[] {
    return this.courses;
  }

  getProjects(): Project[] {
    return this.projects;
  }

  /**
   * Curated, ordered list of technologies offered as project filters.
   * Only techs actually present in projects are kept, to avoid empty results.
   */
  getProjectFilters(): Technology[] {
    const order = ['typescript', 'python', 'fastapi', 'csharp', 'dotnet', 'angular', 'node', 'vercelai', 'n8n', 'llm', 'java', 'php'];
    const byName = new Map<string, Technology>();
    for (const project of this.projects) {
      for (const tech of project.technologies) {
        if (!byName.has(tech.name)) {
          byName.set(tech.name, tech);
        }
      }
    }
    return order
      .map((name) => byName.get(name))
      .filter((tech): tech is Technology => tech !== undefined);
  }
}
