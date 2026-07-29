# KKP-Telefonbot Prototyp

Dieser Prototyp ist ein lokal testbarer, sicherer Startpunkt für einen deutschsprachigen KI-Telefonbot für KKP. Standardmäßig ist `TEST_MODE=true` aktiv. Dadurch werden keine echten ausgehenden Anrufe gestartet.

Der Bot ist so vorbereitet, dass er später eingehende Anrufe über Twilio Voice annehmen, Audiodaten über Twilio Media Streams verarbeiten und eine OpenAI-Realtime-Verbindung für natürliche Gespräche nutzen kann. Gleichzeitig erzwingt der Prototyp klare Sicherheitsgrenzen: kein Anwaltsanspruch, keine verbindliche Rechtsberatung und keine sensiblen Zahlungsdaten.

## Funktionsumfang des Prototyps

- Express-Server mit TypeScript
- `GET /health` für Statusprüfungen
- `POST /twilio/incoming-call` mit gültigem TwiML und vorbereitetem Media-Stream-WebSocket
- `POST /twilio/outbound-call` mit Schutzlogik für Rückrufe
- Demo-Modus ohne OpenAI- oder Twilio-Secrets
- vorbereiteter OpenAI-Realtime-Service für serverseitige WebSocket-Anbindung
- Tests mit Vitest
- ESLint und Prettier

## 1. Voraussetzungen

- Node.js ab Version 20
- npm
- optional später: Twilio-Konto
- optional später: OpenAI-API-Zugang

## 2. Installation

```bash
npm install
```

## 3. `.env` erstellen

Erstelle eine lokale `.env` auf Basis der Vorlage:

```bash
cp .env.example .env
```

Empfohlene Demo-Konfiguration:

```env
PORT=3001
NODE_ENV=development
TEST_MODE=true

OPENAI_API_KEY=
OPENAI_REALTIME_MODEL=gpt-realtime-2.1

TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=

PUBLIC_URL=
KKP_FORWARDING_NUMBER=
KKP_OFFICE_HOURS=
```

Wichtig:

- Trage keine echten Zugangsdaten ins Repository ein.
- Die Datei `.env` ist über `.gitignore` ausgeschlossen.
- Solange `TEST_MODE=true` gesetzt ist, werden keine echten ausgehenden Anrufe ausgelöst.

## 4. Projekt starten

```bash
npm run dev
```

Der Entwicklungsserver läuft standardmäßig auf Port `3001`.

## 5. Health-Route testen

Im Browser oder Terminal:

```bash
curl http://localhost:3001/health
```

Beispielantwort:

```json
{
  "status": "ok",
  "service": "kkp-telefonbot",
  "testMode": true
}
```

## 6. Twilio-Routen lokal testen

### Eingehenden Anruf simulieren

```bash
curl -X POST http://localhost:3001/twilio/incoming-call
```

Die Route liefert TwiML mit deutscher Begrüßung und einem vorbereiteten WebSocket-Stream zurück.

### Ausgehenden Anruf im Testmodus simulieren

```bash
curl -X POST http://localhost:3001/twilio/outbound-call \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+491234567890",
    "confirmed": true,
    "callbackReason": "callback-request"
  }'
```

Im Testmodus wird nur eine simulierte Antwort zurückgegeben.

## 7. Spätere Einrichtung von Twilio

Für den echten Betrieb werden später mindestens benötigt:

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_PHONE_NUMBER`
- `PUBLIC_URL` mit öffentlich erreichbarer HTTPS-Domain

Zusätzlich muss Twilio so konfiguriert werden, dass eingehende Voice-Webhooks auf `/twilio/incoming-call` zeigen und WebSocket-Verbindungen zum Pfad `/ws/media-stream` erlaubt sind.

## 8. Spätere Einrichtung der OpenAI Realtime API

Für die spätere Realtime-Anbindung werden benötigt:

- `OPENAI_API_KEY`
- optional `OPENAI_REALTIME_MODEL`

Ohne API-Key startet der Server trotzdem im Demo-Modus. Die Realtime-Verbindung wird dann nicht aufgebaut.

Die vorbereitete serverseitige WebSocket-Integration orientiert sich an der offiziellen OpenAI-Realtime-WebSocket-Dokumentation:

- https://developers.openai.com/api/docs/guides/realtime-websocket
- https://developers.openai.com/api/reference/resources/realtime/client-events/

## 9. Sicherer Umgang mit Zugangsdaten

- Zugangsdaten nur lokal oder in einem sicheren Secret-Store hinterlegen
- niemals API-Keys oder Tokens committen
- echte Telefonnummern und echte Kundendaten nicht zu Testzwecken verwenden
- Logs regelmäßig prüfen und keine sensiblen Inhalte aufnehmen

## 10. Testmodus und echter Betrieb

### Testmodus

Wenn `TEST_MODE=true` gesetzt ist:

- keine echten ausgehenden Anrufe
- lokale Entwicklung ist sicher möglich
- OpenAI kann fehlen, ohne den Serverstart zu blockieren

### Echter Betrieb

Wenn `TEST_MODE=false` gesetzt wird:

- darf ein ausgehender Anruf nur mit validierter Telefonnummer gestartet werden
- muss der Request ausdrücklich bestätigt sein
- muss ein erlaubter Rückrufgrund angegeben werden
- müssen Twilio-Zugangsdaten vollständig vorhanden sein

Echte Anrufe dürfen erst nach interner Freigabe, Datenschutzprüfung und korrekter Konfiguration aktiviert werden.

## Nützliche Befehle

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Weiterer Ausbau

Der Prototyp bereitet bereits diese Punkte vor:

- strukturierte Gesprächsaufnahme
- spätere Kategorisierung von Anliegen
- spätere Weiterleitung an Mitarbeitende
- Realtime-Audiofluss zwischen Twilio und OpenAI

Aktuell sind `KKP_FORWARDING_NUMBER` und `KKP_OFFICE_HOURS` bewusst Platzhalter. Wenn keine Weiterleitungsnummer konfiguriert ist, soll der Bot später einen Rückrufwunsch aufnehmen statt eine direkte Weiterleitung zu behaupten.
