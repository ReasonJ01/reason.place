const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const output = "_site";
const read = file => fs.readFileSync(path.join(output, file), "utf8");
const catalogue = read("recipes/index.html");
const recipes = fs.readdirSync("src/recipes").filter(file => file.endsWith(".md"));
assert.equal((catalogue.match(/class="recipe-card__link"/g) || []).length, recipes.length);

for (const file of fs.readdirSync(output, { recursive: true })) {
  if (!file.endsWith(".html")) continue;
  const html = read(file);
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"?#]*)/g)) {
    const target = url.endsWith("/") ? url + "index.html" : url;
    assert.ok(fs.existsSync(path.join(output, target)), file + ": missing " + url);
  }
}
console.log("Checked catalogue and internal links.");
