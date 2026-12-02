# Arjun Karthik's portfolio

A portfolio you explore as an island. Each region holds part of my experience, and choosing a place walks the shortest path to it and opens its story.

**Live site:** https://arjunkarthik123.github.io/PersonalPortfolioRemastered/

## What's on the island

| Region | Places |
| --- | --- |
| About me | Background, coursework and skills |
| Co-ops | Citi, Veoneer, Transpire |
| Academia | Undergraduate Research Assistant, Undergraduate Teaching Assistant |
| Projects | SQRChat, Island Pathfinder, Insurance Classifier, LA Crime Detection |
| Extracurriculars | MEMS, Flute Ensemble, MES, MED-T |
| Contact | Email, phone, LinkedIn, GitHub and resume |

Prefer plain text? Everything is also on the [overview page](https://arjunkarthik123.github.io/PersonalPortfolioRemastered/overview).

## How it works

- **The island** is a mesh of 1,500 cells generated ahead of time, so every visitor gets the same map.
- **Routes** are found with Dijkstra's algorithm across the land cells, as in my Island Pathfinder project.
- **The map** is drawn on canvas, with real buttons on top so it works with a mouse, touch or keyboard.
- **Links** such as `/#citi` or `/#projects` open a place or region directly.
- **Motion** is turned off for visitors who prefer reduced motion.

Built with Next.js 14 (App Router), TypeScript, Tailwind CSS and React Icons. It is exported as a static site and hosted on GitHub Pages.

## Run it locally

You need Node.js 18.17 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

To build the static site into `out/` and preview it:

```bash
npm run build
npx serve out
```

Pushing to `master` deploys the site through GitHub Actions.

## Make changes

| To change | Edit |
| --- | --- |
| Roles, projects, skills or contact details | `app/data/places.ts` |
| Where regions and places sit | `scripts/generate-world.mjs`, then run `node scripts/generate-world.mjs` |
| Region headings, colours and map behaviour | `app/components/map/IslandMap.tsx` |
| Styles | `app/globals.css` |
| The social preview image | `scripts/og-image.html`, then capture it as `app/opengraph-image.png` |

To add a place, give it an entry in `app/data/places.ts` and a position in `scripts/generate-world.mjs` under the same id, then regenerate the island.
