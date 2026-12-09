# Portfolio — Joaquín Betes

Portfolio personal de **Joaquín Betes**, Data & AI Engineer.
Aplicación web estática y bilingüe (ES/EN) con una identidad de grilla pixel: cada celda llena del mapa de calor de trayectoria es un dato real.

🔗 **En vivo:** [joaquinbetes.github.io/joaquin_betes_portfolio](https://joaquinbetes.github.io/joaquin_betes_portfolio/)

## Tecnologías

- **Angular 19** (componentes _standalone_, _signals_, control-flow `@if`/`@for`).
- **TypeScript** en modo `strict`.
- **SCSS** con un _design system_ propio basado en _custom properties_ (sin framework CSS).
- Tipografías self-hosted: **Pixelify Sans** (display), **Host Grotesk** (texto) y **Martian Mono** (datos).
- **Bootstrap Icons** para íconos de interfaz e íconos de marca reales para tecnologías.

## Características

- **Bilingüe (ES/EN)** con cambio de idioma en tiempo real y preferencia persistida.
- **Mapa de calor de trayectoria** (2013–hoy) en el hero, generado desde datos tipados.
- **Secciones:** Sobre mí, Experiencia, Proyectos (filtros por tecnología y detalle en `<dialog>` nativo), Stack, Formación y Contacto.
- **Accesibilidad:** skip link, foco visible, menú móvil con `aria-expanded`, marquesina pausable y `prefers-reduced-motion` respetado.
- **Contenido tipado**: experiencia, formación y proyectos viven como datos en `PortfolioService` (sin `innerHTML`).
- **Asistente con RAG y agente** ("Preguntale a mi IA"): chat en un `<dialog>` que muestra en vivo los pasos del agente (búsqueda híbrida con rerank, consultas SQL sobre datos estructurados, GitHub), verifica la respuesta contra la evidencia y cita sus fuentes; también analiza el encaje con una descripción de puesto. Supabase (pgvector + Edge Functions) y Gemini, todo en planes gratuitos, con evaluación automática en CI. Ver [`rag/README.md`](rag/README.md).

## Estructura

```
src/app/
├── interfaces/      # tipos (i18n + modelos de dominio)
├── i18n/            # diccionario de textos de UI (ES/EN)
├── services/        # PortfolioService (datos), ThemeService, LanguageService
├── shared/          # tech-chip y pixel-art (bitmaps dibujados a mano)
└── <secciones>/     # header, profile (hero + trayectoria), about-me, experience, skills,
                     # proyects (+ cards y modal), education, contact, footer
```

## Desarrollo

```bash
npm install
npm start          # http://localhost:4200/
```

## Build y despliegue (GitHub Pages)

El proyecto se compila como SPA estática (sin SSR). El `baseHref` está configurado para el subpath del repositorio.

```bash
npm run build      # genera dist/portfolio_betes_joaquin/browser
npm run deploy     # build + publica en la rama gh-pages con angular-cli-ghpages
```

`public/404.html` actúa como _fallback_ para que GitHub Pages sirva la aplicación ante rutas desconocidas.

## Licencia

Proyecto personal. El código se publica bajo Licencia MIT.
