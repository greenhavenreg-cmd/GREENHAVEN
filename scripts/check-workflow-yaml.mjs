#!/usr/bin/env node
/** Parse every GitHub Actions workflow and reject malformed job/step structures. */
import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"
import yaml from "js-yaml"

const root = join(process.cwd(), ".github", "workflows")
const files = (await readdir(root)).filter((name) => /\.ya?ml$/i.test(name)).sort()
if (!files.length) throw new Error("No GitHub Actions workflow files were found.")
let checked = 0
for (const name of files) {
  const path = join(root, name)
  const document = yaml.load(await readFile(path, "utf8"), { filename: path })
  if (!document || typeof document !== "object" || !document.jobs || typeof document.jobs !== "object") {
    throw new Error(`${name}: workflow must define a jobs mapping`)
  }
  for (const [jobName, job] of Object.entries(document.jobs)) {
    if (!job || typeof job !== "object" || !Array.isArray(job.steps)) {
      throw new Error(`${name}: job ${jobName} must define a steps array`)
    }
    for (const [index, step] of job.steps.entries()) {
      if (!step || typeof step !== "object" || (!step.uses && !step.run)) {
        throw new Error(`${name}: job ${jobName} step ${index + 1} must define uses or run`)
      }
      if (step.uses && !step.uses.startsWith("./") && !/^.+@[0-9a-f]{40}$/i.test(step.uses)) {
        throw new Error(`${name}: job ${jobName} step ${index + 1} must pin external actions to a full commit SHA`)
      }
    }
  }
  console.log(`PASS ${name}: valid YAML and workflow job/step structure`)
  checked++
}
console.log(`GitHub Actions workflow validation: ${checked}/${files.length} passed`)
