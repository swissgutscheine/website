# SwissGutscheine SSR

Echte serverseitige Node.js-Anwendung für SwissGutscheine.

## Lokal starten

```bash
npm install
npm run build
npm start
```

Die Anwendung enthält serverseitig gerenderte Start-, Shop-, Such- und Sitemap-Routen. Supabase kann über `SUPABASE_URL` und `SUPABASE_ANON_KEY` verbunden werden. Ohne diese Variablen wird eine lokale Fallback-Datenquelle verwendet.

## Wichtige Regeln

- `npm run build` muss vor der Veröffentlichung erfolgreich sein.
- Prerender-, Sitemap- und Routenprüfungen dürfen nicht übersprungen werden.
- Geheimnisse gehören ausschließlich in Umgebungsvariablen.
- Die Produktionsdomain wird erst nach Prüfung mit diesem Projekt verbunden.
