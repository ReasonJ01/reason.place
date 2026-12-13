# reason.place

One Eleventy build serves the homepage, [Recipes](/RECIPES.md) at /recipes/
and writing at /blog/. Use Node 22, npm ci, npm run check, then npm run serve.

- src/index.njk: homepage. The shelf uses recipe file slugs.
- src/blog/: Markdown with title, date, description and optional tags, updated
  and draft. Set draft: true to omit a post from the output and indexes.
- src/recipes/: recipe Markdown. Keep titles stable for existing permalinks.
- public/: shared styles, artwork and the recipe-scoped service worker.
- sites/recipes/: legacy hostname redirects only, excluded from the main build.

## Cloudflare Pages cutover

1. For reason-place, set the repository root as the working directory,
   build command to npm run build and output to _site. Do not publish the
   repository root. Verify the branch preview before merging.
2. Merge with a merge commit to retain the source histories. Verify /,
   /recipes/, a recipe, /blog/ and an article on reason.place.
3. Only after verification, serve sites/recipes/_redirects on the old
   recipes.reason.place host (or use equivalent Cloudflare redirect rules).
   Test both the catalogue and an old deep link. The main deployment
   handles legacy /writing/ paths. Keep old repositories for rollback.
