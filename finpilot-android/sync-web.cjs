/* Copies the web app into the Android assets and adds the strict CSP.
   Run from finpilot-android:  node sync-web.cjs
   Re-run after changing anything in ../finpilot-app.

   Email login needs a network exception. By default the CSP keeps
   connect-src 'none' (zero network). For the account build:
     FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs
*/
const fs = require("fs");
const path = require("path");

const authOrigin = (process.env.FINPILOT_AUTH_ORIGIN || "").trim();
if (authOrigin && !/^https:\/\/[a-z0-9.*-]+$/i.test(authOrigin)) {
  console.error("FINPILOT_AUTH_ORIGIN must be an https origin, e.g. https://*.supabase.co");
  process.exit(1);
}

const src = path.resolve(__dirname, "../finpilot-app");
const dest = path.resolve(__dirname, "app/src/main/assets/www");

const CSP = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src " + (authOrigin || "'none'"),
  "font-src 'none'",
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "base-uri 'none'",
  "form-action 'none'"
].join("; ");

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(path.join(dest, "js"), { recursive: true });

let html = fs.readFileSync(path.join(src, "index.html"), "utf8");
if (!html.includes('http-equiv="Content-Security-Policy"')) {
  html = html.replace(
    '<meta name="referrer" content="no-referrer" />',
    '<meta name="referrer" content="no-referrer" />\n' +
      '<meta http-equiv="Content-Security-Policy" content="' + CSP + '" />'
  );
}
fs.writeFileSync(path.join(dest, "index.html"), html);
fs.copyFileSync(path.join(src, "styles.css"), path.join(dest, "styles.css"));
for (const f of fs.readdirSync(path.join(src, "js"))) {
  if (f.endsWith(".js")) fs.copyFileSync(path.join(src, "js", f), path.join(dest, "js", f));
}
console.log("synced web assets to", dest);
console.log("CSP added:", html.includes("Content-Security-Policy"));
console.log("connect-src:", authOrigin || "'none' (offline/private build)");
