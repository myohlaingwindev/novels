# novel-translator

A command-line tool that scrapes English chapters, translates them to Burmese with Gemini, and optionally posts them to the site. It is a separate package: run commands from this folder.

## Commands

```bash
npm install
npm test                                   # node:test, not Vitest
npm start -- <chapter-url>                 # write JSON to output/
npm start -- <chapter-url> --count 5       # follow next-page links
npm start -- <chapter-url> --draft <id>    # also save hidden chapters on novel <id>
npm start -- <chapter-url> --publish <id>  # also publish them to readers
```

`--publish` puts text in front of readers. Ask before running it.

## Settings

Read from `.env` in this folder. Never print or commit these values.

- `GEMINI_API_KEY`
- `TITLE_SELECTOR`, `CONTENT_SELECTOR`, `NEXT_SELECTOR` (the last is required when `--count` is above 1)
- `PUBLISH_URL`, `PUBLISH_TOKEN` (required for `--draft` and `--publish`; the token must match the site's)

`glossary.json` is a list of `{ "source", "burmese" }` pairs applied to every translation.

## Code

- `src/args.ts` options, `src/scrape.ts` page parsing, `src/translate.ts` Gemini call, `src/run.ts` the loop, `src/cli.ts` entry point.
- Imports include the `.ts` extension.
- Network functions take `fetchImpl`, so tests do not touch the network.
- The site rejects posts that do not match `POST /api/chapters` in `../src/controllers/chapters.ts`. Change both together.
