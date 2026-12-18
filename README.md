# HVAC calculator site

Static Astro site for US HVAC sizing and cost calculators. It builds to plain HTML, CSS and JavaScript, so it runs on any shared host (Namecheap Stellar Plus included) with no Node.js server.

## What is in here

| Path | What it holds |
| --- | --- |
| `src/lib/calc/` | Calculation functions, kept apart from the page design |
| `src/lib/calc/tests/` | Tests with known answers for every formula |
| `src/data/site.ts` | Site name, domain, analytics and AdSense IDs (one place) |
| `src/data/calculators.ts` | List of calculators and categories; menus, hubs and the footer read from it |
| `src/components/` | Header, footer, logo, breadcrumbs, cards, icons |
| `src/layouts/` | Page shells: `BaseLayout` (SEO tags) and `CalculatorLayout` |
| `src/pages/` | Every page; the folder name is the URL |
| `src/styles/global.css` | Colors, fonts, spacing and shared styles |
| `public/` | Files copied as they are: `.htaccess`, `robots.txt`, favicon |
| `docs/` | Deployment steps and formula sources |

## First time setup on Windows

1. Install **Node.js LTS** from https://nodejs.org (accept the defaults).
2. Install **VS Code** from https://code.visualstudio.com and **Git** from https://git-scm.com.
3. Unzip this project, for example to `C:\Sites\hvac-site`.
4. Open VS Code, choose **File > Open Folder**, and pick that folder.
5. Open the terminal inside VS Code with **Terminal > New Terminal**. It opens PowerShell in the project folder.
6. Paste these one at a time:

```powershell
npm install
npm test
npm run dev
```

7. Open http://localhost:4321 in your browser. Edits to files show up as soon as you save.

Press `Ctrl + C` in the terminal to stop the local server.

## Everyday commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local preview while you work |
| `npm test` | Runs every formula test |
| `npm run build` | Builds the live site into the `dist` folder |
| `npm run preview` | Shows the built `dist` folder locally |
| `npm run check` | Tests, then build; run this before every upload |

## Adding a calculator

1. Write the formula as a function in `src/lib/calc/` and add tests in `src/lib/calc/tests/`.
2. Add an entry to `src/data/calculators.ts` with `live: true`.
3. Copy `src/pages/window-ac-size-calculator/` to a new folder named after the URL, then change the form, the script and the content.
4. Run `npm run check`.

The homepage, category pages, menus, footer, related links and sitemap update on their own.

## Changing the domain

Change `site` in `astro.config.mjs`, `url` in `src/data/site.ts` and the sitemap line in `public/robots.txt`. Then rebuild.
