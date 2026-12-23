// Opens an .mp4 as a stack of frames, so scrolling can show any of them at once, in either direction.
// The clips have a key frame every few frames (see README), so a short run is decoded around the current one.
export type Frame = { source: CanvasImageSource & { width?: number; height?: number }; key: number };
type Sample = { at: number; size: number };

const text = (b: Uint8Array, i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
function boxes(b: Uint8Array, v: DataView, from: number, to: number) {
  const found: Record<string, [number, number]> = {};
  for (let i = from; i + 8 <= to; ) {
    const size = v.getUint32(i);
    if (size < 8) break;
    found[text(b, i + 4)] = [i + 8, Math.min(to, i + size)];
    i += size;
  }
  return found;
}
// Reads the index at the front of the file. Null while it is still arriving.
function readIndex(b: Uint8Array) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let end = 0;
  for (let i = 0; i + 8 <= b.length; i += Math.max(8, v.getUint32(i))) if (text(b, i + 4) === "moov") end = i + v.getUint32(i);
  if (!end || end > b.length) return null;
  let [from, to] = boxes(b, v, 0, end).moov;
  for (const name of ["trak", "mdia", "minf", "stbl"]) [from, to] = boxes(b, v, from, to)[name];
  const t = boxes(b, v, from, to);
  const avc = t.stsd[0] + 8 + 8 + 78;
  const config = boxes(b, v, avc, t.stsd[1]).avcC;
  const description = b.slice(config[0], config[1]);
  const codec = "avc1." + [1, 2, 3].map((i) => description[i].toString(16).padStart(2, "0")).join("");
  const count = v.getUint32(t.stsz[0] + 8);
  const samples: Sample[] = [];
  const runs = Array.from({ length: v.getUint32(t.stsc[0] + 4) }, (_, i) => [v.getUint32(t.stsc[0] + 8 + i * 12), v.getUint32(t.stsc[0] + 12 + i * 12)]);
  const chunks = v.getUint32(t.stco[0] + 4);
  for (let c = 1; c <= chunks; c++) {
    let at = v.getUint32(t.stco[0] + 4 + c * 4);
    const per = runs.filter((r) => r[0] <= c).pop()![1];
    for (let k = 0; k < per; k++) {
      const size = v.getUint32(t.stsz[0] + 12 + samples.length * 4);
      samples.push({ at, size });
      at += size;
    }
  }
  const keys = Array.from({ length: v.getUint32(t.stss[0] + 4) }, (_, i) => v.getUint32(t.stss[0] + 8 + i * 4) - 1);
  return { codec, description, count, samples, keys };
}

export function openFrames(url: string, count: number, onChange: () => void) {
  let gone = false;
  let data = new Uint8Array(0);
  let got = 0;
  let index: ReturnType<typeof readIndex> = null;
  let decoder: VideoDecoder | null = null;
  let busy = false;
  let wanted = 0;
  let way = 1;
  const runs = new Map<number, (ImageBitmap | undefined)[]>();
  let video: HTMLVideoElement | null = null; // used where frames can't be decoded directly
  let shown = -1;
  let blob = "";
  const abort = new AbortController();

  const runOf = (i: number) => {
    let g = 0;
    while (g + 1 < index!.keys.length && index!.keys[g + 1] <= i) g++;
    return g;
  };
  const drop = (g: number) => {
    runs.get(g)?.forEach((f) => f?.close());
    runs.delete(g);
  };
  async function pump() {
    if (busy || gone || !index || !decoder) return;
    const g = runOf(wanted);
    const near = [g, g + way, g + 2 * way, g - way].filter((x) => x >= 0 && x < index!.keys.length);
    const next = near.find((x) => {
      const last = index!.samples[(index!.keys[x + 1] ?? index!.count) - 1];
      return !runs.has(x) && last.at + last.size <= got;
    });
    if (next === undefined) return;
    busy = true;
    const first = index.keys[next];
    const last = index.keys[next + 1] ?? index.count;
    const run: (ImageBitmap | undefined)[] = [];
    runs.set(next, run);
    const jobs: Promise<void>[] = [];
    receive = (frame) => {
      const i = Math.round(frame.timestamp / 1000);
      jobs.push(
        createImageBitmap(frame)
          .then((f) => {
            if (gone || runs.get(next) !== run) f.close();
            else {
              run[i - first] = f;
              onChange();
            }
          })
          .finally(() => frame.close()),
      );
    };
    try {
      for (let i = first; i < last; i++) {
        const s = index.samples[i];
        decoder.decode(new EncodedVideoChunk({ type: i === first ? "key" : "delta", timestamp: i * 1000, data: data.subarray(s.at, s.at + s.size) }));
      }
      await decoder.flush();
      await Promise.all(jobs);
    } catch {
      if (!gone) useVideo();
      return;
    }
    busy = false;
    for (const x of [...runs.keys()]) if (Math.abs(x - runOf(wanted)) > 2) drop(x);
    pump();
  }
  let receive = (frame: VideoFrame) => frame.close();

  function useVideo() {
    if (video || gone) return;
    for (const g of [...runs.keys()]) drop(g);
    if (decoder && decoder.state !== "closed") decoder.close();
    decoder = null;
    if (got < data.length || !index) return; // the end of the download calls this again
    blob = URL.createObjectURL(new Blob([data], { type: "video/mp4" }));
    video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const seek = () => {
      if (!video || video.seeking || video.readyState < 2) return;
      const now = Math.round(video.currentTime * 25 - 0.5);
      if (now !== shown) {
        shown = now;
        onChange();
      }
      if (now !== wanted) video.currentTime = (wanted + 0.5) / 25;
    };
    video.addEventListener("loadeddata", seek);
    video.addEventListener("seeked", seek);
    video.src = blob;
    seekVideo = seek;
  }
  let seekVideo = () => {};

  async function load() {
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok || !response.body) return;
    const reader = response.body.getReader();
    let direct = typeof VideoDecoder !== "undefined" && typeof createImageBitmap !== "undefined";
    for (;;) {
      const { done, value } = await reader.read();
      if (done || gone) break;
      if (got + value.length > data.length) {
        const more = new Uint8Array(Math.max(got + value.length, data.length * 2));
        more.set(data.subarray(0, got));
        data = more;
      }
      data.set(value, got);
      got += value.length;
      if (!index) {
        index = readIndex(data.subarray(0, got));
        if (index) {
          const end = index.samples[index.count - 1];
          const all = new Uint8Array(Math.max(got, end.at + end.size));
          all.set(data.subarray(0, got));
          data = all;
          const config = { codec: index.codec, description: index.description, optimizeForLatency: true };
          if (direct) direct = await VideoDecoder.isConfigSupported(config).then((r) => !!r.supported, () => false);
          if (gone) break;
          if (direct) {
            decoder = new VideoDecoder({ output: (f) => receive(f), error: () => {} });
            decoder.configure(config);
          }
        }
      }
      pump();
    }
    if (gone) return;
    data = data.subarray(0, got);
    if (!decoder) useVideo();
  }
  load().catch(() => {}); // the still stays

  return {
    count,
    want(i: number, direction: number) {
      if (i === wanted && direction === way) return;
      wanted = i;
      if (direction) way = direction;
      if (video) seekVideo();
      else pump();
    },
    // The frame asked for, or the nearest one that is ready.
    get(i: number): Frame | null {
      if (video) return shown < 0 ? null : { source: video, key: shown };
      if (!index) return null;
      for (let d = 0; d < 40; d++)
        for (const k of d ? [i - d, i + d] : [i]) {
          if (k < 0 || k >= index.count) continue;
          const g = runOf(k);
          const f = runs.get(g)?.[k - index.keys[g]];
          if (f) return { source: f, key: k };
        }
      return null;
    },
    close() {
      gone = true;
      abort.abort();
      for (const g of [...runs.keys()]) drop(g);
      if (decoder && decoder.state !== "closed") decoder.close();
      if (video) {
        video.removeAttribute("src");
        video.load();
      }
      if (blob) URL.revokeObjectURL(blob);
    },
  };
}
