# mobino Social: Änderungen an Postiz

**mobino Social** (https://social.mobino.app) ist ein Angebot der Region Leinetal Marketplace UG (haftungsbeschränkt).
Es läuft auf [Postiz](https://github.com/gitroomhq/postiz-app), einer freien Software unter der
**GNU Affero General Public License v3.0** (AGPL-3.0). Dieses Repository enthält alle Änderungen, die wir am
Programmcode von Postiz vorgenommen haben. Damit erfüllen wir Abschnitt 13 der AGPL: Wer mobino Social nutzt, kann den
Quellcode der laufenden Fassung einsehen und weiterverwenden.

*English summary below.*

## Grundlage

| | |
|---|---|
| Programm | Postiz, https://github.com/gitroomhq/postiz-app |
| Version | **v1.47.0** (`/app/version.txt` im Image) |
| Image | `ghcr.io/gitroomhq/postiz-app@sha256:01b24a4fc1055f6833122c99614805bea702fdc0ee30c9b5d09330b521fa1efa` |
| Lizenz | AGPL-3.0, siehe [`LICENSE`](LICENSE) (unverändert aus dem Postiz-Repository) |

Der unveränderte Quellcode dieser Version steht im Postiz-Repository. Wir bauen Postiz nicht selbst, sondern nutzen das
offizielle Image und ersetzen darin einzelne, bereits übersetzte JavaScript-Dateien (`dist/…`). Weitere Änderungen am
Programm gibt es nicht. Anmeldung, Startseite und Weiterleitungen vor Postiz sind eigene, getrennte Bestandteile und keine
Änderung von Postiz.

## Inhalt

- [`patches/`](patches): die geänderten Dateien vollständig, genau so, wie sie in mobino Social laufen.
- [`diffs/`](diffs): dieselben Änderungen als Unified Diff gegen die Originaldateien aus dem Image oben (`frontend-*.diff`
  für die drei Frontend-Dateien).

Kommentare in den Dateien verweisen teils auf unser internes Betriebs-Repository (`composer.postiz`,
`wartung/patches/README.md`). Die Erklärungen dazu stehen unten.

| Datei | Pfad im Container (unter `/app/apps/backend/dist/`, meist auch `/app/apps/orchestrator/dist/`) | Änderung |
|---|---|---|
| `linkedin.provider.js` | `libraries/nestjs-libraries/src/integrations/social/` | Persönliches LinkedIn-Profil fordert nur `openid`, `profile`, `w_member_social` an, ohne Seiten-Berechtigungen. Die Community Management API muss bei LinkedIn in einer eigenen App stehen. |
| `linkedin.page.provider.js` | `libraries/nestjs-libraries/src/integrations/social/` | LinkedIn-Seiten über eine zweite App: Zugangsdaten aus `LINKEDIN_PAGE_CLIENT_ID`/`LINKEDIN_PAGE_CLIENT_SECRET` (Rückfall auf `LINKEDIN_CLIENT_*`), Scopes ohne OpenID Connect, Profil über `/v2/me` statt `/v2/userinfo`. |
| `cloudflare.storage.js` | `libraries/nestjs-libraries/src/upload/` | S3-Endpoint aus `CLOUDFLARE_ENDPOINT`. So funktionieren R2-Buckets in der EU-Jurisdiktion (`<Konto>.eu.r2.cloudflarestorage.com`). |
| `r2.uploader.js` | `libraries/nestjs-libraries/src/upload/` | Derselbe EU-Endpunkt für den Mehrteil-Upload der Mediathek, der einen eigenen S3-Client baut. |
| `notification.service.js` | `libraries/nestjs-libraries/src/database/prisma/notifications/` | Mail „Beitrag veröffentlicht“ sofort statt eine Stunde später gesammelt (`if (digest && false)`). |
| `wordpress.provider.js` | `libraries/nestjs-libraries/src/integrations/social/` | Ohne eigens gesetztes Hauptbild wird das erste Bild des Beitrags hochgeladen und als `featured_media` gesetzt. |
| `copilot.controller.js` | `apps/backend/src/api/routes/` (nur backend) | Ohne `OPENAI_API_KEY` antwortet der Copilot-Endpunkt mit HTTP 501, statt die Anfrage offen zu lassen (blockierte sonst andere Anfragen). |
| `email.service.js` | `libraries/nestjs-libraries/src/services/` | Fuß jeder Mail auf Deutsch, mit Pflichtangaben des Anbieters und einem Link zu diesem Repository. |
| `niedersachsen-app.provider.js` (neu) | `libraries/nestjs-libraries/src/integrations/social/` | Kanal „Niedersachsen.App“: erbt vom WordPress-Kanal, feste Adresse (`MOBINO_PORTAL_URL`, sonst `https://niedersachsen.app`), fragt nur Kennung und Geheimnis aus dem mobino-Konto ab, deutsche Fehlermeldungen, eigene interne ID. Interne Kennung `niedersachsenapp` ohne Bindestrich, weil Postiz die Warteschlange aus dem Teil vor dem ersten Bindestrich bildet. Das Portal bietet dafür eine WordPress-kompatible Schnittstelle unter `/wp-json/wp/v2/`. |
| `integration.manager.js` | `libraries/nestjs-libraries/src/integrations/` | Kanal „Niedersachsen.App“ hinter WordPress in die Kanalliste eingetragen. |
| `all.providers.settings.js` | `libraries/nestjs-libraries/src/dtos/posts/providers-settings/` | Für `niedersachsenapp` gelten dieselben Prüfregeln der Beitragseinstellungen wie für WordPress (`WordpressDto`). |

Zusätzlich drei Dateien des Frontends unter [`patches/frontend/`](patches/frontend), Pfad im Container
`/app/apps/frontend/.next/static/chunks/`: `0rgx91hk6zujx.js`, `2tq8vwchuuo1p.js`, `3a5ff-g4pvq07.js`, `1dycqo0p8n4t2.js`. Sie sind minifiziert,
deshalb hier die Ersetzungen im Klartext. In den ersten drei je genau einmal:

- `localStorage.getItem("landingUrl")||(localStorage.setItem("landingUrl",window.location.href),localStorage.setItem("referrer",document.referrer))`
  → `void 0`: Die Einstiegsseite und die Herkunftsseite werden nicht mehr im Browser gespeichert.
- `{let t=e.get("utm_source")||e.get("utm")||e.get("ref");t&&!…&&…(t)}` → `{}`: Kampagnen-Parameter aus der Adresse werden
  nicht mehr im Browser gespeichert.

In `1dycqo0p8n4t2.js` wird der Grafik-Editor (Polotno) ausgeblendet, der ohne eigenen Schlüssel `api.polotno.com` und
Google Fonts aufruft: Der Knopf „Design Media“ im Beitragseditor bekommt `className:"hidden"`, der Knopf „Editor“ im
Medien-Feld wird durch `null` ersetzt, und beide Handler beginnen mit `!1&&`, öffnen also nichts mehr. Außerdem gilt
für Uploads `maxFileSize:104857600` statt `1e9` (100 MB je Datei), und der Hinweis „Select or upload pictures (maximum 1 GB
per upload).“ lautet „Bilder auswählen oder hochladen (höchstens 100 MB je Datei).“

In `3uitrmntf4ixq.js` und der vorgerenderten Server-Fassung `ssr/[root-of-the-server]__0xbux57._.js` (Pfad im Container
`/app/apps/frontend/.next/server/chunks/ssr/`) zeigen die Links unter der Registrierung nicht mehr auf
`https://postiz.com/terms` und `https://postiz.com/privacy`, sondern auf unsere Nutzungsbedingungen und unsere
Datenschutzerklärung.

In `09wj5u69w0m_o.js` (Statistik-Seite) verschwindet der Ladekreis, sobald Daten da sind: `return n?` → `return n&&!h?`.
Vorher blieb er stehen, wenn die Ansicht innerhalb von zwei Sekunden zweimal aufgebaut wurde, weil die Bibliothek SWR den
zweiten Abruf unterdrückt und der Ladezustand nur im Abruf selbst zurückgesetzt wird.

In `2_zx5qlswal_c.js` bekommt der Kanal „Niedersachsen.App“ im Beitragseditor dieselbe Eingabemaske wie WordPress
(Überschrift, Hauptbild, Art): hinter `{identifier:"wordpress",component:t9},` steht zusätzlich
`{identifier:"niedersachsenapp",component:t9},`. Das Symbol der Kachel liegt als
[`patches/icons/niedersachsenapp.png`](patches/icons) unter `/app/apps/frontend/public/icons/platforms/` (das Einhorn-Logo von
mobino, nicht aus Postiz).

Außerhalb von Postiz, im vorgeschalteten nginx: eine Content-Security-Policy, die Skripte nur von der eigenen Adresse
zulässt (`script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:`). So lädt der Browser Stripe.js nicht, das Postiz
sonst auf jeder Seite einbindet. Außerdem beantwortet nginx die Tracking-Endpunkte `/api/public/t` und `/api/user/t`
mit 204, ohne sie an Postiz weiterzugeben.

## Einbinden

Die Dateien werden schreibgeschützt über das Original-Image gelegt, zum Beispiel mit Docker Compose:

```yaml
services:
  postiz:
    image: ghcr.io/gitroomhq/postiz-app@sha256:01b24a4fc1055f6833122c99614805bea702fdc0ee30c9b5d09330b521fa1efa
    volumes:
      - ./patches/linkedin.provider.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/integrations/social/linkedin.provider.js:ro
      - ./patches/linkedin.provider.js:/app/apps/orchestrator/dist/libraries/nestjs-libraries/src/integrations/social/linkedin.provider.js:ro
      - ./patches/linkedin.page.provider.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/integrations/social/linkedin.page.provider.js:ro
      - ./patches/linkedin.page.provider.js:/app/apps/orchestrator/dist/libraries/nestjs-libraries/src/integrations/social/linkedin.page.provider.js:ro
      - ./patches/cloudflare.storage.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/upload/cloudflare.storage.js:ro
      - ./patches/cloudflare.storage.js:/app/apps/orchestrator/dist/libraries/nestjs-libraries/src/upload/cloudflare.storage.js:ro
      - ./patches/r2.uploader.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/upload/r2.uploader.js:ro
      - ./patches/notification.service.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/database/prisma/notifications/notification.service.js:ro
      - ./patches/notification.service.js:/app/apps/orchestrator/dist/libraries/nestjs-libraries/src/database/prisma/notifications/notification.service.js:ro
      - ./patches/wordpress.provider.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/integrations/social/wordpress.provider.js:ro
      - ./patches/wordpress.provider.js:/app/apps/orchestrator/dist/libraries/nestjs-libraries/src/integrations/social/wordpress.provider.js:ro
      - ./patches/copilot.controller.js:/app/apps/backend/dist/apps/backend/src/api/routes/copilot.controller.js:ro
      - ./patches/email.service.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/services/email.service.js:ro
      - ./patches/email.service.js:/app/apps/orchestrator/dist/libraries/nestjs-libraries/src/services/email.service.js:ro
      - ./patches/frontend/0rgx91hk6zujx.js:/app/apps/frontend/.next/static/chunks/0rgx91hk6zujx.js:ro
      - ./patches/frontend/2tq8vwchuuo1p.js:/app/apps/frontend/.next/static/chunks/2tq8vwchuuo1p.js:ro
      - ./patches/frontend/3a5ff-g4pvq07.js:/app/apps/frontend/.next/static/chunks/3a5ff-g4pvq07.js:ro
      - ./patches/frontend/1dycqo0p8n4t2.js:/app/apps/frontend/.next/static/chunks/1dycqo0p8n4t2.js:ro
      - ./patches/frontend/3uitrmntf4ixq.js:/app/apps/frontend/.next/static/chunks/3uitrmntf4ixq.js:ro
      - "./patches/frontend/ssr/[root-of-the-server]__0xbux57._.js:/app/apps/frontend/.next/server/chunks/ssr/[root-of-the-server]__0xbux57._.js:ro"
      - ./patches/niedersachsen-app.provider.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/integrations/social/niedersachsen-app.provider.js:ro
      - ./patches/niedersachsen-app.provider.js:/app/apps/orchestrator/dist/libraries/nestjs-libraries/src/integrations/social/niedersachsen-app.provider.js:ro
      - ./patches/integration.manager.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/integrations/integration.manager.js:ro
      - ./patches/integration.manager.js:/app/apps/orchestrator/dist/libraries/nestjs-libraries/src/integrations/integration.manager.js:ro
      - ./patches/all.providers.settings.js:/app/apps/backend/dist/libraries/nestjs-libraries/src/dtos/posts/providers-settings/all.providers.settings.js:ro
      - ./patches/all.providers.settings.js:/app/apps/orchestrator/dist/libraries/nestjs-libraries/src/dtos/posts/providers-settings/all.providers.settings.js:ro
      - ./patches/frontend/2_zx5qlswal_c.js:/app/apps/frontend/.next/static/chunks/2_zx5qlswal_c.js:ro
      - ./patches/icons/niedersachsenapp.png:/app/apps/frontend/public/icons/platforms/niedersachsenapp.png:ro
      - ./patches/frontend/09wj5u69w0m_o.js:/app/apps/frontend/.next/static/chunks/09wj5u69w0m_o.js:ro
```

Die Dateien passen nur zum oben genannten Image. Bei einer anderen Postiz-Version die Originale neu aus dem Image holen
und die Änderungen aus `diffs/` von Hand übertragen.

## Stand und Kontakt

Dieses Repository wird bei jeder Änderung der laufenden Fassung mitgezogen. Fragen an
[redaktion@mobino.app](mailto:redaktion@mobino.app).
[Impressum](https://mobino.app/impressum) · [Datenschutz](https://mobino.app/datenschutz)

---

## English summary

mobino Social (https://social.mobino.app) runs [Postiz](https://github.com/gitroomhq/postiz-app) **v1.47.0**
(image digest above), licensed under the AGPL-3.0. This repository publishes every modification we made to Postiz,
as required by section 13 of the AGPL: the complete modified files in `patches/` and unified diffs against the
original image files in `diffs/`. The files are mounted read-only over the official image. We do not modify Postiz
in any other way. Changes: reduced LinkedIn profile scopes, a separate LinkedIn page app, a configurable R2 endpoint
for EU buckets, a featured image fallback for WordPress, an HTTP 501 answer from the copilot endpoint when no OpenAI key
is set, a German mail footer with the provider's legal details, three frontend chunks that no longer store
landing page, referrer and UTM parameters in local storage, one that hides the Polotno design editor and limits uploads
to 100 MB, mails for published posts sent immediately instead of an hourly digest, an additional channel
"Niedersachsen.App" (a WordPress-compatible API of our portal with a fixed address and our own logo), and the sign-up page
with links to our own terms and privacy policy instead of postiz.com, and an analytics view whose loading spinner no
longer stays when data is already there (see the replacements above). Contact: redaktion@mobino.app.
