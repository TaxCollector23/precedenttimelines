# Historical Timeline Builder

A deployable full-stack app that builds historical timelines from web research and returns structured JSON.

## What it does

- Takes a historical topic from the user
- Searches Wikipedia for timeline/history pages
- Fetches page extracts from the web
- Parses dated events
- Sorts them chronologically
- Shows a clean dark timeline UI
- Exports the result as JSON
- Exposes a JSON API endpoint

No OpenAI key. No Anthropic key. No database. No setup secrets.

## Run locally

```bash
npm start
```

Open:

```text
http://localhost:3000
```

## JSON endpoint

```http
POST /api/timeline
Content-Type: application/json

{
  "topic": "French Revolution",
  "maxEvents": 18
}
```

Example response shape:

```json
{
  "ok": true,
  "timeline": {
    "schemaVersion": "1.0",
    "topic": "French Revolution",
    "generatedAt": "2026-05-06T00:00:00.000Z",
    "researchMethod": "Wikipedia search + page extraction + date/event parsing. No API key required.",
    "sourcePages": [],
    "eventCount": 0,
    "events": []
  }
}
```

## Deploy on Render

Use these settings:

| Setting | Value |
|---|---|
| Type | Web Service |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Environment Variable | `NODE_VERSION=22.12.0` or newer |

## Deploy on Railway

Use:

```text
Start command: npm start
```

## Notes

This app uses public Wikipedia/MediaWiki web endpoints. They do not require a key, but they do require internet access from the deployed server.

The timeline generation is heuristic. It is useful for drafts, school projects, and research starting points, but you should still verify major events manually from the linked source pages.
