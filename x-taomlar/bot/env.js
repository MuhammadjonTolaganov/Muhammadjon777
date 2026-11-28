/* bot/.env faylini o'qiydi. Vercel'da bu fayl yo'q — muhit o'zgaruvchilari ishlatiladi. */
"use strict";
const fs = require("fs"), path = require("path");
module.exports = function loadEnv() {
  const p = path.join(__dirname, ".env");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
};
