// Runs the Toolbox engine off the main thread. The page starts this worker as
// worker.js?engine=<file>; the engine (compiled from toolbox/web/main.dart by
// scripts/toolbox.mjs) defines self.bitanonToolbox(op, argsJson).
const engine = new URL(self.location.href).searchParams.get('engine');
let ready = null;
try {
  if (!engine || !/^engine\.[0-9a-f]+\.js$/.test(engine)) throw new Error('No engine file given.');
  importScripts(engine);
  if (typeof self.bitanonToolbox !== 'function') throw new Error('The engine did not start.');
} catch (e) {
  ready = e instanceof Error ? e.message : String(e);
}

self.onmessage = (event) => {
  const { id, op, args } = event.data;
  if (ready) {
    self.postMessage({ id, result: { ok: false, error: `The Toolbox engine could not load: ${ready}` } });
    return;
  }
  let result;
  try {
    result = JSON.parse(self.bitanonToolbox(op, JSON.stringify(args ?? {})));
  } catch (e) {
    result = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  self.postMessage({ id, result });
};
