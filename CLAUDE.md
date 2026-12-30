# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start development server (localhost:5173)
npm run build        # TypeScript check + Vite production build
npm run lint         # Run ESLint
npm run lint:fix     # Auto-fix ESLint issues
npm run format       # Format with Prettier
npm run dev:yaml     # Convert YAML to JSON, then start dev server
npm run setup        # Interactive setup script for new installations
npm run llm:build    # Generate llms.txt, llms-full.txt, per-page .md, sitemap.xml, robots.txt into public/
npm run social -- <spec.yaml>  # Render social media graphics into out/social/ (see the social-graphics skill)
npm run social:check # Check and render the queued daily Facebook posts (see social/README.md)
```

Pre-commit hook runs `lint-staged` automatically (ESLint + Prettier on staged files).

## Architecture

This is a React 19 + TypeScript + Vite app for Philippine Local Government Units (LGUs). It uses React Router, Tailwind CSS, i18next for multilingual support, and a YAML-based content system.

### Routing

`src/App.tsx` defines six routes:

- `/` — Home page
- `/services` / `/services/:category` — Services listing
- `/government` / `/government/:category` — Government section listing
- `/:documentSlug` / `/:lang/:documentSlug` — Document viewer (markdown content, used by both services and government)

### Content System

Content is stored as YAML and Markdown files under `content/`. Two parallel content trees exist:

#### Services (`content/services/`)

1. **`src/data/services.yaml`** — Top-level service categories (name, slug, icon, description). The `icon` field must be a valid Lucide React icon name.
2. **`content/services/{category-slug}/index.yaml`** — Lists pages under each category (`pages:` array with `name`, `slug`, `description`).
3. **`content/services/{category-slug}/{page-slug}.md`** — Actual markdown content for each service page.

When adding a new service category, you must:

- Add an entry to `src/data/services.yaml`
- Create `content/services/{slug}/index.yaml`
- Add the static import and mapping entry to `src/data/yamlLoader.ts` (`categoryIndexMap`)

#### Government (`content/government/`)

1. **`src/data/government.yaml`** — Top-level government categories (name, slug, icon, description).
2. **`content/government/{category-slug}/index.yaml`** — Lists pages under each category.
3. **`content/government/{category-slug}/{page-slug}.md`** — Markdown content for each department/office page.

When adding a new government category, you must:

- Add an entry to `src/data/government.yaml`
- Create `content/government/{slug}/index.yaml`
- Add the static import and mapping entry to `src/data/yamlLoader.ts` (`govCategoryIndexMap`)

Markdown files are loaded dynamically via `import()` in `src/lib/markdownLoader.ts`. The title is extracted from the first `# Heading` and the description from the first paragraph.

#### Companion JSON files

A markdown page can have an optional companion JSON file with the same slug (e.g. `executive.md` + `executive.json`). The loader attempts to import the JSON and passes it to `interpolate()`, which replaces `{PLACEHOLDER}` tokens in the markdown. Resolution order: JSON value → `VITE_<KEY>` env var → unchanged token.

Example: `{MAYOR}` in the markdown is replaced with the `MAYOR` value from `executive.json`, or `VITE_MAYOR` if no JSON file exists.

### Machine-readable output

`scripts/build-llm-files.js` runs on `dev` and `build` and writes generated (gitignored) files into `public/`: `llms.txt`, `llms-full.txt`, a markdown copy of every page at its URL + `.md` (e.g. `/services/business/foo.md`), `sitemap.xml` and `robots.txt`. Absolute URLs use `VITE_WEBSITE_URL`. It and `build-search-index.js` share the content walker in `scripts/lib/content.js`.

`scripts/build-og.js` runs after `vite build` (`npm run og:build`). For every page it writes a 1200×630 share image to `dist/og/<path>.png` and a copy of the app shell at `dist/<path>.html` (served at `/<path>` through `cleanUrls` in `vercel.json`) with that page's title, description, canonical URL and Open Graph / Twitter tags, because link-preview crawlers don't run JavaScript. The `SEO` component points at the same image URL in the browser. The human-readable `/sitemap` page is `src/pages/Sitemap.tsx`.

`scripts/build-social.js` renders social media graphics (announcement, stat, list and event templates in square, portrait, story and landscape sizes) from a YAML spec into `out/social/` (gitignored). The workflow, template fields and copy rules are in `.claude/skills/social-graphics/SKILL.md`. It shares colours, font, logo and the flag sun with `build-og.js` through `scripts/lib/brand.js`, so brand changes go there.

The daily Facebook post is a dated file in `social/queue/`. `scripts/social-queue.js` checks and renders it with a design from `scripts/social/designs.js`, and `scripts/post-facebook.js` publishes it from the workflow `.github/workflows/facebook-post.yml`, with no approval step after `main`.

### Internationalization

- i18next with `HttpBackend` loads translation files from `public/locales/{lang}/common.json`
- Language detection order: `localStorage` → `navigator` → `htmlTag`
- Fallback language: `en`
- Supported languages are defined in `src/types/index.ts` (`LanguageType`)
- Currently only `public/locales/en/common.json` exists

### Environment Variables

The app uses `VITE_GOVERNMENT_NAME` (referenced in `Services.tsx`) for branding. Additional env vars are configured via the setup script.

### UI Components

The design system's colours, `tablet:` breakpoint (641px), `width-container`, `type-*` text sizes, `link*` styles, `.button` and `.checkbox` are defined in `src/index.css`.

Reusable primitives live in `src/components/ui/`: `Section`, `Heading`, `Text`, `Breadcrumbs`, `LinkList`, `RelatedLinks`, `SummaryList`, `StepList`, `Tabs`, `Accordion`, `Details`, `NotificationBanner`, `ScrollToTop`. Use these instead of raw HTML elements for consistency.

Content pages render through `src/components/guide/GuideBody.tsx`, which splits the markdown at `## ` headings (`src/lib/guideSections.ts`) and shows the content template's sections as components: "What You Need to Know" table → summary list, "How to Apply" `### Option` subsections → tabs and `Step N` headings (or a `1. **Title**` list) → step by step, "Official Citizen's Charter" → details, "Contact Information" `- **Key**: value` lines → summary list, "Frequently Asked Questions" `**Q:**`/`A:` pairs → accordion, and "Related Services" links → the sidebar. A section that doesn't match its expected shape renders as plain markdown.

### Code Style

- Single quotes, 2-space indentation, trailing commas (ES5), semicolons, 80-char line width (enforced by Prettier)
- Arrow functions omit parens for single arguments
