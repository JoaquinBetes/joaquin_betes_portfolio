# Conocimiento extra del asistente

Además de los datos del sitio, el asistente aprende de los archivos de esta carpeta.

- Nombre: `<tema>.es.md` y `<tema>.en.md` (uno por idioma).
- Cada sección que empieza con `## Título` se convierte en un fragmento indexado.
- Escribí en tercera persona ("Joaquín trabajó…"), con datos concretos.
- No pongas nada que no quieras que sea público: el asistente lo puede contar.

Después de editar, al hacer push a `main` el workflow **RAG knowledge** regenera,
sincroniza y evalúa solo. A mano:

```bash
npm run rag:build              # regenera rag/documents.json y rag/structured.json
OPS_TOKEN=... npm run rag:sync # sincroniza con Supabase y genera los embeddings que cambiaron
```

Ver `rag/README.md`.
