/// <reference lib="webworker" />
import { KokoroTTS } from 'kokoro-js';

/** Runs the Kokoro voice model off the main thread. Loads once, then turns text into a WAV blob. */
let tts: Promise<KokoroTTS> | null = null;
const load = () => (tts ??= KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
  dtype: 'q8', device: 'wasm',
  progress_callback: (p: { status: string; progress?: number }) => { if (p.status === 'progress' && p.progress !== undefined) postMessage({ t: 'progress', pct: Math.round(p.progress) }); },
}));

onmessage = async (e: MessageEvent<{ t: 'load' } | { t: 'say'; id: number; text: string }>) => {
  try {
    const model = await load();
    if (e.data.t === 'load') { postMessage({ t: 'ready' }); return; }
    const audio = await model.generate(e.data.text, { voice: 'af_heart', speed: 1.05 });
    postMessage({ t: 'audio', id: e.data.id, blob: audio.toBlob() });
  } catch (err) {
    postMessage({ t: 'error', message: String(err) });
  }
};
