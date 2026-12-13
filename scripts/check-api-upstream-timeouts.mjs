#!/usr/bin/env node
/** Ensure every direct API-route fetch has an explicit finite timeout. */
import { readdir, readFile } from "node:fs/promises"
import { join, dirname, relative } from "node:path"
import { fileURLToPath } from "node:url"
const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const apiRoot = join(root, "app", "api")
async function walk(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...await walk(path))
    else if (/\.tsx?$/.test(entry.name)) out.push(path)
  }
  return out
}
let checked = 0
const failures = []
for (const file of await walk(apiRoot)) {
  const source = await readFile(file, "utf8")
  let offset = 0
  while (true) {
    const start = source.indexOf("fetch(", offset)
    if (start < 0) break
    let i = start + 6, depth = 1, quote = null, escaped = false
    while (i < source.length && depth > 0) {
      const ch = source[i]
      if (quote) {
        if (escaped) escaped = false
        else if (ch === "\\") escaped = true
        else if (ch === quote) quote = null
      } else if (ch === "'" || ch === '"' || ch === "`") quote = ch
      else if (ch === "(") depth++
      else if (ch === ")") depth--
      i++
    }
    const call = source.slice(start, i)
    const line = source.slice(0, start).split("\n").length
    checked++
    if (!/\bsignal\s*:|AbortSignal\.timeout\s*\(|timeoutMs\s*:/.test(call)) {
      failures.push(`${relative(root, file)}:${line} fetch has no explicit timeout`)
    }
    offset = i
  }
}
if (failures.length) {
  console.error(failures.map((x) => `FAIL ${x}`).join("\n"))
  process.exit(1)
}
console.log(`PASS API upstream timeout coverage: ${checked} direct fetch calls have finite timeout contracts.`)
