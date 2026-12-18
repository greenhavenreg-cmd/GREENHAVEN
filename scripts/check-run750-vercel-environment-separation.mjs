#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const read = (p) => JSON.parse(readFileSync(p, "utf8"))
const profile = read("config/deployment-profile.json")
const root = read("vercel.json")
const mainnet = read("DEPLOYMENT-REPAIR/mainnet-vercel.json")
const testnet = read("DEPLOYMENT-REPAIR/testnet-vercel.json")
assert.ok(["mainnet", "testnet"].includes(profile.profile))
assert.deepEqual(root, profile.profile === "mainnet" ? mainnet : testnet)
assert.ok(!mainnet.buildCommand.includes("preflight-testnet-deployment.mjs"))
assert.ok(testnet.buildCommand.includes("preflight-testnet-deployment.mjs"))
assert.deepEqual(mainnet.headers, testnet.headers)
assert.deepEqual(mainnet.crons, testnet.crons)
console.log(`PASS Vercel ${profile.profile} root config is bound to its own deployment profile; the opposite profile is preserved separately`)
