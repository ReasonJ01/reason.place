# Recipe Notebook

A personal recipe notebook at https://reason.place/recipes/, set in Inter on warm neutrals. The catalogue is a typographic index-card grid: each entry shows a number, category, timing, title and key ingredients. There are no photographs, so pages load with type and CSS only. Recipes are reading pages with grouped ingredients, a numbered method, and kitchen notes. The layout stacks on mobile, and recipe pages use two columns on wider screens. Print styles use the same type-led layout. Timers and ingredient checkboxes have been removed.

## Quick Start

```bash
npm ci
npm run check
npm run build
npm run serve
```

Then open http://localhost:8080

## Dictate a recipe to an agent

Tell your GitHub-connected agent to add a recipe to `ReasonJ01/reason.place`, then dictate or paste your rough notes. The agent should read `AGENTS.md`, write the recipe, run checks, and give you a Cloudflare preview to review. When you ask it to publish, it merges the change and checks the production deployment.

You do not need to format Markdown, run a terminal, or open Cloudflare for each recipe. Missing optional details can be left out. The agent should ask about anything essential rather than inventing it.

The live site is https://reason.place/recipes/.

## Adding Recipes

1. Create a new `.md` file in `src/recipes/`
2. Use the format:

```markdown
---
title: Recipe Name
category: Cake                # optional - short label for the index card
prep_time: 15 min             # optional
cook_time: 12 min             # optional
servings: 4                   # optional
categories: [dinner, pasta]   # optional
source: Site or book name     # optional - attribution
source_url: https://...       # optional - link when source is set
---

## Ingredients
- Item 1
- Item 2

## Instructions
1. Step one
2. Step two

## Notes
- Optional tips
```

3. Run `npm run build`

Only `title`, `## Ingredients`, and `## Instructions` are required. Use one ingredient or numbered step per line; do not wrap steps onto multiple lines or add subheadings. Put component names at the start of ingredient lines, such as `- Fruit: 650 g pears`; consecutive matching labels become ingredient group headings. Ingredients and Instructions display plain text; Notes supports Markdown. Quote YAML values containing punctuation such as a colon. The catalogue links each recipe automatically.

The catalogue updates automatically from the recipe files. Published URLs come from the recipe title, so changing an existing title also changes its URL.

## Checks and deployment

`npm run validate` checks recipe structure and metadata. `npm run check` runs the regression tests and full site build. `npm run build` also validates recipes before building, so an invalid recipe stops a normal Cloudflare build. GitHub runs `npm run check` for pull requests and pushes to `main`.

See [site deployment](README.md) for the shared build. For each recipe:

1. The agent creates a branch and pull request, then checks the build and the Cloudflare preview for that commit.
2. Review the recipe in the preview. Tell the agent to publish when ready.
3. The agent merges into `main`, waits for the Cloudflare deployment result for the merged commit, and checks the recipe's live URL.

If a preview or deployment does not appear, inspect the PR checks and Cloudflare branch deployment controls before changing the setup. If a deployment fails, inspect the build log. Report a successful deployment separately from a live-page check if the live domain cannot be reached.

## PWA

The site is a Progressive Web App—installable and works offline for cached pages. Online page visits fetch current content so newly published recipes appear; offline visits use a saved copy when available. An already-open page needs reloading to show changes. Icons are generated on build. Deploy over HTTPS for full PWA features.
