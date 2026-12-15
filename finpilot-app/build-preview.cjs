/* Builds finpilot-preview.html: one self-contained file for chat previews.
   The real app stays split into index.html + styles.css + js/*.js. */
const fs = require("fs");
const path = require("path");

const root = __dirname;
let html = fs.readFileSync(path.join(root, "index.html"), "utf8");

html = html.replace(
  '<link rel="stylesheet" href="styles.css" />',
  () => "<style>\n" + fs.readFileSync(path.join(root, "styles.css"), "utf8") + "\n</style>"
);

html = html.replace(/<script src="js\/([a-z]+)\.js"><\/script>/g, (m, name) => {
  const code = fs.readFileSync(path.join(root, "js", name + ".js"), "utf8");
  return "<script>\n" + code + "\n</script>";
});

const out = path.join(root, "finpilot-preview.html");
fs.writeFileSync(out, html);
console.log("wrote", out, (html.length / 1024).toFixed(1) + " KB");
console.log("external refs left:", (html.match(/src="js\/|href="styles\.css"/g) || []).length);
