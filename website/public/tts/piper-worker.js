/*
 * Male neural voice for the website assistant, run in the visitor's browser (no server, no paid API).
 * Piper TTS (MIT) on ONNX Runtime Web. The phonemizer glue (piper-phonemize.js) is copied from
 * @diffusionstudio/vits-web 1.0.3 (MIT); its wasm and espeak data, ONNX Runtime and the voice come from CDNs.
 * The voice model is downloaded once and kept in the browser's Cache Storage, so later visits start at once.
 *
 * Messages in:  { type: "load", voice }   { type: "speak", id, text }
 * Messages out: { type: "progress", pct }  { type: "ready" }  { type: "audio", id, wav }  { type: "error", id?, message }
 */
const ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/";
const PHONEMIZE = "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize";
const VOICES = "https://huggingface.co/rhasspy/piper-voices/resolve/main/";
const CACHE = "rf-voice-v1";

let ort, session, config, createPhonemize;
let queue = Promise.resolve();

async function cached(url, onProgress) {
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = cache && (await cache.match(url));
  if (hit) return hit.arrayBuffer();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const total = +(res.headers.get("content-length") || 0);
  const reader = res.body.getReader();
  const parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    if (onProgress && total) onProgress(got / total);
  }
  const blob = new Blob(parts);
  if (cache) await cache.put(url, new Response(blob)).catch(() => {});
  return blob.arrayBuffer();
}

function voicePath(voice) {
  // en_US-kusal-medium -> en/en_US/kusal/medium/en_US-kusal-medium
  const [locale, name, quality] = voice.split("-");
  return `${locale.split("_")[0]}/${locale}/${name}/${quality}/${voice}`;
}

async function phonemeIds(text) {
  return new Promise(async (resolve, reject) => {
    const mod = await createPhonemize({
      print: (line) => resolve(JSON.parse(line).phoneme_ids),
      printErr: (line) => reject(new Error(line)),
      locateFile: (f) => (f.endsWith(".wasm") ? `${PHONEMIZE}.wasm` : f.endsWith(".data") ? `${PHONEMIZE}.data` : f),
    });
    mod.callMain(["-l", config.espeak.voice, "--input", JSON.stringify([{ text }]), "--espeak_data", "/espeak-ng-data"]);
  });
}

function wav(samples, rate) {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const w = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  w(36, "data"); view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  return view.buffer;
}

async function load(voice) {
  ort = await import(`${ORT}esm/ort.min.js`);
  ort.env.wasm.wasmPaths = ORT;
  ort.env.wasm.numThreads = 1; // threads need cross-origin isolation, which the site doesn't use
  ({ createPiperPhonemize: createPhonemize } = await import("./piper-phonemize.js"));
  const path = VOICES + voicePath(voice);
  config = JSON.parse(new TextDecoder().decode(await cached(`${path}.onnx.json`)));
  const model = await cached(`${path}.onnx`, (f) => postMessage({ type: "progress", pct: Math.round(f * 100) }));
  session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"] });
  await phonemeIds("Hello."); // warms up the phonemizer download before the first real sentence
}

async function speak(text) {
  const ids = await phonemeIds(text);
  const { noise_scale, length_scale, noise_w } = config.inference;
  const feeds = {
    input: new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor("float32", Float32Array.from([noise_scale, length_scale, noise_w]), [3]),
  };
  if (Object.keys(config.speaker_id_map || {}).length) feeds.sid = new ort.Tensor("int64", BigInt64Array.from([0n]), [1]);
  const { output } = await session.run(feeds);
  return wav(output.data, config.audio.sample_rate);
}

onmessage = ({ data }) => {
  // One job at a time: ONNX Runtime sessions don't run in parallel.
  queue = queue.then(async () => {
    try {
      if (data.type === "load") { await load(data.voice); postMessage({ type: "ready" }); }
      if (data.type === "speak") { const buf = await speak(data.text); postMessage({ type: "audio", id: data.id, wav: buf }, [buf]); }
    } catch (e) {
      postMessage({ type: "error", id: data.id, message: String(e && e.message || e).slice(0, 200) });
    }
  });
};
