/**
 * Browser-side 16 kHz mono 16-bit PCM WAV recorder & encoder.
 * Produces compact (~32 KB/s) WAV audio universally accepted by Sarvam AI and Gemini STT.
 */

const TARGET_SAMPLE_RATE = 16000;

export function encodeWav16kMono(
  chunks: Float32Array[],
  sourceSampleRate: number
): Blob {
  let totalLength = 0;
  for (const c of chunks) {
    totalLength += c.length;
  }

  const merged = new Float32Array(totalLength);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  // Downsample linearly to 16 kHz mono
  const ratio = sourceSampleRate / TARGET_SAMPLE_RATE;
  const outputLength = Math.max(1, Math.floor(merged.length / ratio));
  const samples = new Int16Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const srcIdx = i * ratio;
    const idx0 = Math.floor(srcIdx);
    const idx1 = Math.min(idx0 + 1, merged.length - 1);
    const frac = srcIdx - idx0;
    const sample = merged[idx0] * (1 - frac) + merged[idx1] * frac;
    const clamped = Math.max(-1, Math.min(1, sample));
    samples[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  const dataByteLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, TARGET_SAMPLE_RATE, true);
  view.setUint32(28, TARGET_SAMPLE_RATE * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(view, 36, "data");
  view.setUint32(40, dataByteLength, true);

  let byteOffset = 44;
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(byteOffset, samples[i], true);
    byteOffset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function writeAscii(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

export interface WavCaptureController {
  stop: () => Promise<Blob>;
  abort: () => void;
}

export function startBrowserWavCapture(
  stream: MediaStream
): WavCaptureController | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }

  const source = ctx.createMediaStreamSource(stream);
  const processor = ctx.createScriptProcessor(4096, 1, 1);
  // Route through zero-gain node so ScriptProcessor fires without audible echo
  const zeroGain = ctx.createGain();
  zeroGain.gain.value = 0;

  const chunks: Float32Array[] = [];
  processor.onaudioprocess = (ev) => {
    const input = ev.inputBuffer.getChannelData(0);
    chunks.push(new Float32Array(input));
  };

  source.connect(processor);
  processor.connect(zeroGain);
  zeroGain.connect(ctx.destination);

  let stopped = false;

  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    try {
      processor.disconnect();
      source.disconnect();
      zeroGain.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    stream.getTracks().forEach((tr) => tr.stop());
    void ctx.close().catch(() => {});
  };

  return {
    stop: async () => {
      const sampleRate = ctx.sampleRate || 48000;
      cleanup();
      if (chunks.length === 0) {
        return new Blob([], { type: "audio/wav" });
      }
      return encodeWav16kMono(chunks, sampleRate);
    },
    abort: cleanup,
  };
}
