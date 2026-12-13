const fs = require("fs");
const path = require("path");
const markdownIt = require("markdown-it");
const { parseRecipe } = require("./scripts/recipe-format");

const md = new markdownIt();

const amount = /^[\d\s.,/+%¼½¾⅓⅔⅛⅜⅝⅞–—-]+(?:cups?|tablespoons?|tbsp\.?|teaspoons?|tsp\.?|grams?|g|kg|ml|l|cl|oz|lb|pinch(?:es)?|handful|splash|dash|large|medium|small|rounded|heaped|level)?\b\.?\s*(?:\([^)]*\)\s*)?/i;

const ingredientName = (line) => {
  let text = line
    .replace(/^[-*]\s+/, "")
    .replace(/^[A-Za-z][A-Za-z &-]*:\s+/, "")
    .replace(/^(?:about|roughly|approximately|approx\.?)\s+/i, "");
  for (let i = 0; i < 3; i++) {
    text = text.replace(amount, "").replace(/^(?:of|very)\s+/i, "");
  }
  return text.split(",")[0].trim();
};

module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "public/_headers": "_headers" });
  eleventyConfig.addPassthroughCopy({ "public/fonts": "fonts" });
  eleventyConfig.addPassthroughCopy({ "public/canopy": "canopy" });
  eleventyConfig.addPassthroughCopy({ "public/css": "css" });
  eleventyConfig.addPassthroughCopy({ "public/icons": "icons" });
  eleventyConfig.addPassthroughCopy({ "public/manifest.webmanifest": "manifest.webmanifest" });
  eleventyConfig.addPassthroughCopy({ "public/sw.js": "recipes/sw.js" });

  eleventyConfig.addFilter("markdown", function (content) {
    if (!content) return "";
    return md.render(content);
  });

  eleventyConfig.addCollection("recipes", function (collectionApi) {
    return collectionApi.getFilteredByGlob("src/recipes/*.md").sort((a, b) => {
      const titleA = (a.data.title || "").toLowerCase();
      const titleB = (b.data.title || "").toLowerCase();
      return titleA.localeCompare(titleB);
    });
  });

  eleventyConfig.addFilter("parseRecipeSections", function (inputPath) {
    if (!inputPath) return {};
    const fullPath = path.join(process.cwd(), inputPath);
    if (!fs.existsSync(fullPath)) return {};
    return parseRecipe(fs.readFileSync(fullPath, "utf8")).sections;
  });

  eleventyConfig.addFilter("keyIngredients", function (inputPath, limit = 4) {
    if (!inputPath) return "";
    const fullPath = path.join(process.cwd(), inputPath);
    if (!fs.existsSync(fullPath)) return "";
    const ingredients = parseRecipe(fs.readFileSync(fullPath, "utf8")).sections.Ingredients || "";
    const names = [];
    for (const line of ingredients.split("\n").map((item) => item.trim()).filter(Boolean)) {
      const name = ingredientName(line);
      if (!name || names.some((seen) => seen.toLowerCase() === name.toLowerCase())) continue;
      names.push(name);
      if (names.length === limit) break;
    }
    return names.join(" · ");
  });

  eleventyConfig.addFilter("ingredientGroups", function (text) {
    if (!text) return [];
    const groups = [];
    const lines = text.split(/\n/).map((line) => line.replace(/^[-*]\s*/, "").trim()).filter(Boolean);
    for (const line of lines) {
      const component = line.match(/^([A-Za-z][A-Za-z &-]*):\s+(.+)$/);
      const title = component ? component[1] : "";
      const item = component ? component[2] : line;
      if (!groups.length || groups[groups.length - 1].title !== title) {
        groups.push({ title, items: [] });
      }
      groups[groups.length - 1].items.push(item);
    }
    return groups;
  });

  eleventyConfig.addFilter("instructionsToList", function (text) {
    if (!text) return [];
    return text
      .split(/\n/)
      .map((line) => line.replace(/^\d+\.\s*/, "").trim())
      .filter(Boolean);
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
    },
  };
};
