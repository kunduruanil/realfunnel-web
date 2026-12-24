#!/usr/bin/env node
/**
 * Smoke test for the voice avatar's Bedrock setup. Run from the website folder:
 *   node scripts/test-bedrock.mjs
 *
 * Reads .env.local (never committed). Checks that AWS_BEARER_TOKEN_BEDROCK works, that each model in the chain
 * streams a reply, that the fallback moves on when a model fails, and, if a plain model ID is refused, which
 * regional prefix (au., apac., global.) works. It never prints the token.
 */
import { config } from "dotenv";
import { BedrockRuntimeClient, ConverseStreamCommand } from "@aws-sdk/client-bedrock-runtime";

config({ path: ".env.local", quiet: true });

const region = process.env.AWS_REGION || "ap-southeast-2";
const token = process.env.AWS_BEARER_TOKEN_BEDROCK?.trim();
const chain = [process.env.BEDROCK_PRIMARY_MODEL_ID, process.env.BEDROCK_FAST_FALLBACK_MODEL_ID, process.env.BEDROCK_SMART_FALLBACK_MODEL_ID].filter(Boolean);

if (!token || token.startsWith("<")) {
  console.error("AWS_BEARER_TOKEN_BEDROCK is not set in .env.local. Paste your Bedrock API key there and run again.");
  process.exit(1);
}
console.log(`Region ${region}. Token: set. Models: ${chain.join(" -> ") || "(none set)"}\n`);

const client = new BedrockRuntimeClient({ region, token: { token }, authSchemePreference: ["httpBearerAuth"], maxAttempts: 1 });
const safe = (e) => `${e?.name ?? "Error"}${e?.$metadata?.httpStatusCode ? ` ${e.$metadata.httpStatusCode}` : ""}: ${String(e?.message ?? e).replace(/(ABSK|bedrock-api-key-)[A-Za-z0-9+/=_-]+/g, "[redacted]").slice(0, 220)}`;

async function tryModel(modelId) {
  const started = Date.now();
  let first = 0;
  let text = "";
  const res = await client.send(new ConverseStreamCommand({
    modelId,
    messages: [{ role: "user", content: [{ text: "In one short sentence, say hello to a real estate builder in Hyderabad." }] }],
    inferenceConfig: { maxTokens: 60, temperature: 0.3 },
    ...(/nova-2/.test(modelId) ? { additionalModelRequestFields: { reasoningConfig: { type: "disabled" } } } : {}),
  }), { abortSignal: AbortSignal.timeout(20000) });
  for await (const ev of res.stream ?? []) {
    const t = ev.contentBlockDelta?.delta?.text;
    if (t) { first ||= Date.now() - started; text += t; }
  }
  return { first, total: Date.now() - started, text: text.trim() };
}

const working = {};
for (const id of chain) {
  const base = id.replace(/^(au|apac|global|us|eu|jp)\./, "");
  for (const candidate of [...new Set([id, `au.${base}`, `apac.${base}`, `global.${base}`])]) {
    try {
      const r = await tryModel(candidate);
      console.log(`OK   ${candidate}  first token ${r.first} ms, done ${r.total} ms\n     "${r.text}"`);
      working[id] = candidate;
      break;
    } catch (e) {
      console.log(`FAIL ${candidate}  ${safe(e)}`);
      if (/UnrecognizedClient|Unauthorized|AccessDenied|403|401/i.test(safe(e)) && candidate === id) break; // auth problem, prefixes won't help
    }
  }
  console.log("");
}

console.log("Fallback check: a model that does not exist, then the chain.");
for (const id of ["amazon.does-not-exist-v1:0", ...Object.values(working)]) {
  try {
    await tryModel(id);
    console.log(`  fell back to ${id}: OK`);
    break;
  } catch (e) {
    console.log(`  ${id} failed as expected (${safe(e).split(":")[0]}), moving on`);
  }
}

console.log("\nSummary:");
for (const id of chain) console.log(`  ${id}: ${working[id] ? (working[id] === id ? "works as is" : `use ${working[id]} instead`) : "not working"}`);
if (!Object.keys(working).length) {
  console.log("\nNo model worked with ConverseStream. If this key is a Mantle-only key, set BEDROCK_TRANSPORT=mantle and use model IDs from:");
  console.log(`  curl -s https://bedrock-mantle.${region}.api.aws/v1/models -H "Authorization: Bearer $AWS_BEARER_TOKEN_BEDROCK"`);
  process.exit(1);
}
