#!/usr/bin/env node
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import ts from 'typescript'

const root = resolve(import.meta.dirname, '..')
const scanRoots = ['app', 'components', 'features', 'contexts', 'hooks']
const files = []
function walk(directory) {
  let entries
  try { entries = readdirSync(directory, { withFileTypes: true }) } catch { return }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === '.git') continue
    const file = join(directory, entry.name)
    if (entry.isDirectory()) walk(file)
    else if (/\.(tsx|jsx)$/.test(entry.name)) files.push(file)
  }
}
for (const directory of scanRoots) walk(join(root, directory))

const violations = []
let explicitButton = 0
let explicitSubmit = 0
for (const file of files) {
  const source = readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      if (node.tagName.getText(sf) === 'button') {
        const type = node.attributes.properties.find((attribute) => ts.isJsxAttribute(attribute) && attribute.name.getText(sf) === 'type')
        if (!type) violations.push(`${relative(root, file)}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}: button has implicit type`)
        else if (type.initializer && ts.isStringLiteral(type.initializer)) {
          if (!['button', 'submit', 'reset'].includes(type.initializer.text)) violations.push(`${relative(root, file)}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}: invalid button type`)
          if (type.initializer.text === 'button') explicitButton++
          if (type.initializer.text === 'submit') explicitSubmit++
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
}
if (violations.length) {
  console.error(violations.slice(0, 100).join('\n'))
  console.error(`Frontend button semantics: FAIL (${violations.length} violation(s))`)
  process.exit(1)
}
console.log(`Frontend button semantics: PASS (${files.length} TSX/JSX files; ${explicitButton} explicit button controls; ${explicitSubmit} explicit submit controls; no implicit button types)`)
