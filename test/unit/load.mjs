// Loads the PURE source files (list parsed from tools/build.py) and returns
// their top-level declarations as an object. Runs in the current realm so
// assert.deepStrictEqual works on returned objects.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export function pureFiles() {
  const py = fs.readFileSync(path.join(ROOT, "tools", "build.py"), "utf8");
  const m = py.match(/^PURE = \[([\s\S]*?)\]/m);
  if (!m) throw new Error("PURE list not found in tools/build.py");
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}

export function readSource(rel) {
  return fs.readFileSync(path.join(ROOT, "src", rel), "utf8");
}

export function load() {
  let code = "";
  const names = [];
  for (const rel of pureFiles()) {
    const file = path.join(ROOT, "src", rel);
    if (!fs.existsSync(file)) continue;
    const src = fs.readFileSync(file, "utf8");
    code += "\n" + src;
    for (const m of src.matchAll(/^(?:const|let|var|(?:async\s+)?function)\s+([A-Za-z_$][\w$]*)/gm)) names.push(m[1]);
  }
  const wrapped = '(function(){"use strict";' + code + "\nreturn {" + names.join(",") + "};})()";
  return vm.runInThisContext(wrapped, { filename: "bundle.js" });
}
