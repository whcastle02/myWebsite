// Draws graded video on a canvas, with words that sit in the sky behind whoever is in front of it.
const fragment = `
precision mediump float;
varying vec2 v;
uniform sampler2D uFilm,uName;
uniform vec2 uCover,uPx,uAt,uText;
uniform float uShow,uBlack,uLight,uRaw;
vec3 grade(vec3 x){
  vec3 w=vec3(.2126,.7152,.0722);
  float L=dot(x,w);
  float g=max(0.,x.g-max(x.r,x.b));
  x=L+(x-L)*.58-g*vec3(.10,.16,.02);
  x=clamp(x*.82,0.,1.);
  x=x*x*(3.-2.*x)*.55+x*.45;
  L=dot(x,w);
  return x*(1.+(vec3(1.,.955,.84)-1.)*L)*.86+vec3(.03,.075,.055)*(1.-L)*(1.-L);
}
void main(){
  vec2 uv=(v-uAt)*uCover+uAt;
  vec3 c=texture2D(uFilm,uv).rgb;
  vec3 k=c;
  k+=texture2D(uFilm,uv+uPx*vec2(2.,0.)).rgb+texture2D(uFilm,uv-uPx*vec2(2.,0.)).rgb;
  k+=texture2D(uFilm,uv+uPx*vec2(0.,2.)).rgb+texture2D(uFilm,uv-uPx*vec2(0.,2.)).rgb;
  k/=5.;
  float L=dot(k,vec3(.2126,.7152,.0722));
  float sky=max(smoothstep(.10,.18,k.b-k.r)*smoothstep(.32,.42,L),smoothstep(.56,.66,L)*smoothstep(-.02,.05,k.b-.86*k.r));
  // Stills are graded already, so their sky is dimmer and warmer.
  float dim=max(smoothstep(.03,.07,k.b-k.r)*smoothstep(.30,.38,L),smoothstep(.42,.52,L)*smoothstep(0.,.06,k.b-.68*k.r));
  sky=mix(sky,dim,uRaw);
  float n=texture2D(uName,vec2((v.x+uText.y)*uText.x,1.-v.y)).a*sky*uShow;
  vec3 o=mix(mix(grade(min(c*uLight,1.)),c,uRaw),vec3(1.,.975,.91),n);
  vec2 q=v-.5;
  o*=1.-dot(q,q)*.55;
  gl_FragColor=vec4(o*(1.-uBlack),1.);
}`;

// text can hold two phrases with a | between them: the first starts in the middle and the second follows it in.
export type Title = { text: string; size: number; track: number; y: number };

// Thin capitals, set letter by letter. The A has no crossbar.
export function drawTitle(target: HTMLCanvasElement, w: number, h: number, t: Title, limit = 4096) {
  const size = t.size * w;
  const track = t.track * size;
  const font = `300 ${size}px Jost`;
  const g = target.getContext("2d")!;
  g.font = font;
  const wide = (c: string) => (c === "|" ? w * 0.75 : c === " " ? size * 0.62 : (c === "A" ? size * 0.7 : g.measureText(c).width) + track);
  const length = (words: string) => [...words].reduce((s, c) => s + wide(c), -track);
  const total = length(t.text);
  const full = total + size * 0.4;
  const k = Math.min(1, limit / full);
  target.width = Math.round(full * k);
  target.height = Math.round(h * k);
  g.scale(k, k);
  g.font = font;
  g.fillStyle = g.strokeStyle = "#fff9e8";
  g.lineWidth = size * 0.062;
  g.lineJoin = "miter";
  let x = (full - total) / 2;
  const y = h * t.y;
  for (const c of t.text) {
    if (c === "A") {
      g.beginPath();
      g.moveTo(x + size * 0.03, y);
      g.lineTo(x + size * 0.35, y - size * 0.7);
      g.lineTo(x + size * 0.67, y);
      g.stroke();
    } else if (c !== " " && c !== "|") g.fillText(c, x, y);
    x += wide(c);
  }
  // In screens: how wide the words are, and how far left they sit when the first phrase is centred.
  const lead = t.text.split("|")[0];
  return { screens: full / w, centred: (length(lead) + size * 0.4) / w / 2 - 0.5 };
}

type Source = HTMLVideoElement | HTMLImageElement;
type Look = { show?: number; black?: number; shift?: number; top?: number; light?: number; fresh?: boolean };
const sizeOf = (s: Source) => ("videoWidth" in s ? [s.videoWidth, s.videoHeight] : [s.naturalWidth, s.naturalHeight]);

export function createStage(el: HTMLCanvasElement) {
  return createGpuStage(el) ?? createPlainStage(el);
}

// The same picture for browsers without WebGL: a small copy of each frame finds the sky.
function createPlainStage(el: HTMLCanvasElement) {
  const fresh = el.getContext("2d");
  if (!fresh) return null;
  const g = fresh;
  const words = document.createElement("canvas");
  const sky = document.createElement("canvas");
  const layer = document.createElement("canvas");
  const s = sky.getContext("2d", { willReadFrequently: true })!;
  const l = layer.getContext("2d")!;
  const step = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  let screens = 1;
  let centred = 0;
  return {
    // Where the words are after some scrolling: from the middle (or just off the right edge) to off the left.
    travel(progress: number, fromMiddle: boolean) {
      const from = fromMiddle ? centred : -0.96;
      return from + progress * (screens - from);
    },
    fit(box: HTMLElement, title: Title, detail = 1) {
      el.width = layer.width = Math.round(box.clientWidth * detail);
      el.height = layer.height = Math.round(box.clientHeight * detail);
      sky.width = 400;
      sky.height = Math.max(1, Math.round((400 * el.height) / el.width));
      ({ screens, centred } = drawTitle(words, el.width, el.height, title));
    },
    paint(source: Source, { show = 1, black = 0, shift = 0, top = 0.5, light = 1, fresh = true }: Look = {}) {
      const [vw, vh] = sizeOf(source);
      const w = el.width;
      const h = el.height;
      const k = Math.max(w / vw, h / vh);
      const crop = [(vw - w / k) / 2, (vh - h / k) * (1 - top), w / k, h / k] as const;
      const still = "naturalWidth" in source;
      g.filter = still ? "none" : `brightness(${0.68 + (light - 1) * 0.12}) contrast(1.06) saturate(0.72) sepia(0.2)`;
      g.drawImage(source, ...crop, 0, 0, w, h);
      g.filter = "none";
      if (show > 0.01) {
        s.drawImage(source, ...crop, 0, 0, sky.width, sky.height);
        const frame = s.getImageData(0, 0, sky.width, sky.height);
        const d = frame.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i] / 255;
          const b = d[i + 2] / 255;
          const L = 0.2126 * r + (0.7152 * d[i + 1]) / 255 + 0.0722 * b;
          d[i + 3] =
            255 *
            (still
              ? Math.max(step(0.03, 0.07, b - r) * step(0.3, 0.38, L), step(0.42, 0.52, L) * step(0, 0.06, b - 0.68 * r))
              : Math.max(step(0.1, 0.18, b - r) * step(0.32, 0.42, L), step(0.56, 0.66, L) * step(-0.02, 0.05, b - 0.86 * r)));
        }
        s.putImageData(frame, 0, 0);
        l.globalCompositeOperation = "copy";
        l.drawImage(sky, 0, 0, w, h);
        l.globalCompositeOperation = "source-in";
        l.drawImage(words, -shift * w, 0, screens * w, h);
        g.globalAlpha = show;
        g.drawImage(layer, 0, 0);
        g.globalAlpha = 1;
      }
      if (black > 0.01) {
        g.fillStyle = `rgba(0,0,0,${black})`;
        g.fillRect(0, 0, w, h);
      }
    },
    dispose() {},
  };
}

function createGpuStage(el: HTMLCanvasElement) {
  const gl = el.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}"],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const at = (n: string) => gl.getUniformLocation(program, n);
  const u = { cover: at("uCover"), px: at("uPx"), at: at("uAt"), text: at("uText"), show: at("uShow"), black: at("uBlack"), light: at("uLight"), raw: at("uRaw") };
  gl.uniform1i(at("uFilm"), 0);
  gl.uniform1i(at("uName"), 1);
  for (const unit of [0, 1]) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  }
  const words = document.createElement("canvas");
  let screens = 1;
  let centred = 0;
  return {
    // Where the words are after some scrolling: from the middle (or just off the right edge) to off the left.
    travel(progress: number, fromMiddle: boolean) {
      const from = fromMiddle ? centred : -0.96;
      return from + progress * (screens - from);
    },
    fit(box: HTMLElement, title: Title, detail = 1) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5) * detail;
      el.width = Math.round(box.clientWidth * dpr);
      el.height = Math.round(box.clientHeight * dpr);
      gl.viewport(0, 0, el.width, el.height);
      ({ screens, centred } = drawTitle(words, el.width, el.height, title));
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words);
    },
    // shift: how far the words have moved left, in screens. top: which part of a tall frame to keep, 1 = the top.
    paint(source: Source, { show = 1, black = 0, shift = 0, top = 0.5, light = 1, fresh = true }: Look = {}) {
      const [vw, vh] = sizeOf(source);
      if (fresh) {
        gl.activeTexture(gl.TEXTURE0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      }
      const va = vw / vh;
      const ba = el.width / el.height;
      gl.uniform2f(u.cover, Math.min(1, ba / va), Math.min(1, va / ba));
      gl.uniform2f(u.at, 0.5, top);
      gl.uniform2f(u.px, 1 / vw, 1 / vh);
      gl.uniform1f(u.raw, "naturalWidth" in source ? 1 : 0); // stills are graded already
      gl.uniform2f(u.text, 1 / screens, shift);
      gl.uniform1f(u.show, show);
      gl.uniform1f(u.black, black);
      gl.uniform1f(u.light, light);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
