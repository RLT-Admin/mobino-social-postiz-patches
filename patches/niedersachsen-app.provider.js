"use strict";
// mobino (16.12.2026, Bernd: „WordPress kopieren, mobino-Logo, Niedersachsen.App drunter“): eigener Kanal für das Portal.
//
// niedersachsen.app spricht gegenüber Postiz WordPress (Niedersachsen.App/docs/portal-kanal.md): Ein Beitrag wird dort eine
// Neuigkeit des Vereins, Betriebs oder der Gemeinde. Bisher ging das nur über die allgemeine WordPress-Kachel mit Domain,
// Username und Application Password. Dieser Kanal ist derselbe Weg mit fester Adresse und den Begriffen aus dem
// mobino-Konto (Kennung und Geheimnis unter Konto → Kanäle). Beitragseinstellungen (Überschrift, Hauptbild, Art) wie
// WordPress: gleiche Prüfregeln (all.providers.settings.js) und gleiche Eingabemaske im Editor (Frontend-Chunk).
//
// Interne Kennung `niedersachsenapp` (ohne Bindestrich, siehe Konstruktor). Gemountet neben wordpress.provider.js (backend und orchestrator), eingetragen in integration.manager.js.
Object.defineProperty(exports, "__esModule", { value: true });
exports.NiedersachsenAppProvider = void 0;
const wordpress_provider_1 = require("./wordpress.provider");

const PORTAL = process.env.MOBINO_PORTAL_URL || "https://niedersachsen.app";

class NiedersachsenAppProvider extends wordpress_provider_1.WordpressProvider {
    constructor() {
        super(...arguments);
        // Kennung OHNE Bindestrich (Fix 16.12.2026): Postiz leitet die Temporal-Warteschlange aus dem Teil vor dem ersten
        // Bindestrich ab und startet für Kennungen mit Bindestrich keinen eigenen Arbeiter (Varianten wie linkedin-page
        // laufen über „linkedin“). „niedersachsen-app“ landete so in einer Warteschlange „niedersachsen“ ohne Arbeiter.
        this.identifier = 'niedersachsenapp';
        this.name = 'Niedersachsen.App';
    }
    async customFields() {
        return [
            {
                key: 'username',
                label: 'Kennung',
                validation: `/^kanal_.+/`,
                type: 'text',
            },
            {
                key: 'password',
                label: 'Geheimnis',
                validation: `/.+/`,
                type: 'password',
                hint: `Im mobino-Konto anlegen: ${PORTAL}/konto/kanaele`,
            },
        ];
    }
    async authenticate(params) {
        const eingabe = JSON.parse(Buffer.from(params.code, 'base64').toString());
        const daten = {
            domain: PORTAL,
            username: String(eingabe.username || '').trim(),
            password: String(eingabe.password || '').trim(),
        };
        const code = Buffer.from(JSON.stringify(daten)).toString('base64');
        const ergebnis = await super.authenticate({ ...params, code });
        if (typeof ergebnis === 'string') {
            if (/rejected|Invalid credentials/i.test(ergebnis)) {
                return 'Kennung oder Geheimnis passen nicht. Lege im mobino-Konto unter Konto → Kanäle einen neuen Schlüssel an.';
            }
            return 'niedersachsen.app ist gerade nicht erreichbar. Bitte später noch einmal versuchen.';
        }
        // Eigene interne ID, damit sich ein über die WordPress-Kachel verbundener Kanal mit demselben Schlüssel nicht
        // mit diesem überschreibt (Postiz vergleicht Organisation + interne ID).
        return { ...ergebnis, id: 'niedersachsen-app_' + ergebnis.id };
    }
}
exports.NiedersachsenAppProvider = NiedersachsenAppProvider;
