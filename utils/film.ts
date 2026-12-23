// Draws graded video on a canvas, with words that sit in the sky behind whoever is in front of it.
const fragment = `
precision mediump float;
varying vec2 v;
uniform sampler2D uFilm,uName;
uniform vec2 uCover,uPx,uAt,uText;
uniform float uShow,uBlack,uLight;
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
  float n=texture2D(uName,vec2((v.x+uText.y)*uText.x,1.-v.y)).a*sky*uShow;
  vec3 o=mix(grade(min(c*uLight,1.)),vec3(1.,.975,.91),n);
  vec2 q=v-.5;
  o*=1.-dot(q,q)*.55;
  gl_FragColor=vec4(o*(1.-uBlack),1.);
}`;

export type Title = { text: string; size: number; track: number; y: number; slide?: boolean };

// Thin capitals, set letter by letter. The A has no crossbar.
export function drawTitle(target: HTMLCanvasElement, w: number, h: number, t: Title, limit = 4096) {
  const size = t.size * w;
  const track = t.track * size;
  const font = `300 ${size}px Jost`;
  const g = target.getContext("2d")!;
  g.font = font;
  const wide = (c: string) => (c === " " ? size * 0.62 : (c === "A" ? size * 0.7 : g.measureText(c).width) + track);
  const total = [...t.text].reduce((s, c) => s + wide(c), -track);
  const full = t.slide ? total + size * 0.4 : w;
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
    } else if (c !== " ") g.fillText(c, x, y);
    x += wide(c);
  }
  return full / w; // how many screens wide the words are
}

export function createStage(el: HTMLCanvasElement) {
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
  const u = { cover: at("uCover"), px: at("uPx"), at: at("uAt"), text: at("uText"), show: at("uShow"), black: at("uBlack"), light: at("uLight") };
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
  return {
    get screens() {
      return screens;
    },
    fit(box: HTMLElement, title: Title) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      el.width = Math.round(box.clientWidth * dpr);
      el.height = Math.round(box.clientHeight * dpr);
      gl.viewport(0, 0, el.width, el.height);
      screens = drawTitle(words, el.width, el.height, title);
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words);
    },
    // shift: how far the words have moved left, in screens. top: which part of a tall frame to keep, 1 = the top.
    paint(video: HTMLVideoElement, { show = 1, black = 0, shift = 0, top = 0.5, light = 1 } = {}) {
      gl.activeTexture(gl.TEXTURE0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      const va = video.videoWidth / video.videoHeight;
      const ba = el.width / el.height;
      gl.uniform2f(u.cover, Math.min(1, ba / va), Math.min(1, va / ba));
      gl.uniform2f(u.at, 0.5, top);
      gl.uniform2f(u.px, 1 / video.videoWidth, 1 / video.videoHeight);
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
