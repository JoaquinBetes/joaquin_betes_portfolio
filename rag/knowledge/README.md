# Conocimiento extra del asistente

Además de los datos del sitio, el asistente aprende de los archivos de esta carpeta.

- Nombre: `<tema>.es.md` y `<tema>.en.md` (uno por idioma).
- Cada sección que empieza con `## Título` se convierte en un fragmento indexado.
- Escribí en tercera persona ("Joaquín trabajó…"), con datos concretos.
- No pongas nada que no quieras que sea público: el asistente lo puede contar.

Después de editar:

```bash
npm run rag:build   # regenera rag/documents.json y rag/.sync.sql
```

y sincronizá con Supabase (ver `rag/README.md`).
