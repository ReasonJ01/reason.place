# reason.place

One Eleventy build serves the homepage and [Recipes](/RECIPES.md) at /recipes/.
Use Node 22, npm ci, npm run check, then npm run serve.

- src/index.njk: homepage. The catalogue link uses the current recipe count.
- src/recipes/: recipe Markdown. Keep titles stable for existing permalinks.
- public/: shared styles, artwork and the recipe-scoped service worker.
- sites/recipes/: legacy hostname redirects only, excluded from the main build.

## Cloudflare Pages cutover

1. For reason-place, set the repository root as the working directory,
   build command to npm run build and output to _site. Do not publish the
   repository root. Verify the branch preview before merging.
2. Merge with a merge commit to retain the source histories. Verify /,
   /recipes/ and an individual recipe on reason.place.
3. Only after verification, serve sites/recipes/_redirects on the old
   recipes.reason.place host (or use equivalent Cloudflare redirect rules).
   Test both the catalogue and an old deep link. Keep the Recipes repository for rollback.
