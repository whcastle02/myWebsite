<script setup lang="ts">
import { createStage } from "~/utils/film";
// One continuous shot, filmed by Ubaidah. Scrolling moves between moments; each plays at its real speed.
// utils/film.ts grades it and puts his name in the sky, behind him.
const props = defineProps<{ progress: number }>();
const root = ref<HTMLElement | null>(null);
const poster = ref<HTMLImageElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
const wait = ref<HTMLVideoElement | null>(null);
const shot = ref<HTMLVideoElement | null>(null);
const live = ref(false);
// [scroll position it starts at, where it starts in the shot, where it stops]
const moments = [
  [0, -1, -1], // empty hillside, looping
  [0.13, 0, 5.24], // he walks in and looks out to sea
  [0.44, 5.24, 11.26], // turns, laughs, leaps
  [0.84, 11.26, 13.84], // covers the lens
] as const;
const moment = computed(() => {
  let i = 0;
  moments.forEach((m, k) => {
    if (props.progress >= m[0]) i = k;
  });
  return i;
});


let stop = () => {};
onMounted(() => {
  const el = canvas.value!;
  const box = root.value!;
  const loop = wait.value!;
  const main = shot.value!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tall = box.clientWidth < box.clientHeight;
  loop.src = `/film/wait${tall ? "-tall" : ""}.mp4`;
  const stage = createStage(el);
  if (!stage) return;

  let frame = 0;
  let visible = true;
  let show = 0;
  let black = 0;
  let current: HTMLVideoElement = loop;
  let until = Infinity;
  let drawn = -1;
  let rolling = false; // a frame of film has been shown
  let held = false; // the still has been drawn
  const paint = () => {
    frame = 0;
    const video = current.readyState >= 2 ? current : null;
    if (current === main && main.currentTime >= until && !main.paused) main.pause();
    const wantShow = moment.value < 3 ? 1 : 0;
    const wantBlack = moment.value === 3 && (main.currentTime > 13.62 || main.ended) ? 1 : 0;
    show += (wantShow - show) * (still ? 1 : 0.05);
    black += (wantBlack - black) * (still ? 1 : 0.2);
    const settling = Math.abs(wantShow - show) + Math.abs(wantBlack - black) > 0.004;
    if (video && (settling || video.currentTime !== drawn)) {
      drawn = video.currentTime;
      stage.paint(video, { show, black });
      rolling = true;
      if (!live.value) live.value = true;
    }
    // Until the film arrives, the still carries his name.
    const img = poster.value;
    if (!rolling && !held && img?.complete && img.naturalWidth) {
      held = true;
      show = 1;
      stage.paint(img);
      live.value = true;
    }
    if (visible && (settling || !video || !current.paused)) frame = requestAnimationFrame(paint);
  };
  const wake = () => {
    if (!frame && visible) frame = requestAnimationFrame(paint);
  };
  // Held in memory, so jumping to any moment works on every host.
  let loaded = false;
  let blob = "";
  let left = false;
  fetch(`/film/shot${tall ? "-tall" : ""}.mp4`)
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("no film"))))
    .then((b) => {
      if (left) return;
      blob = URL.createObjectURL(b);
      main.addEventListener("loadeddata", () => {
        loaded = true;
        if (visible) go(moment.value, moment.value);
      }, { once: true });
      main.src = blob;
      main.load();
    })
    .catch(() => {}); // the empty hillside keeps playing
  const run = (v: HTMLVideoElement) => v.play().then(wake).catch(wake);
  function go(i: number, before = 0) {
    if (i === 0 || !loaded) {
      main.pause();
      current = loop;
      if (!still) run(loop);
      return wake();
    }
    const [, from, to] = moments[i];
    loop.pause();
    until = to;
    // Carry on if the last moment just ended; otherwise cut to the right place.
    if (still || i !== before + 1 || i === 1 || main.currentTime < from - 1.2) main.currentTime = still ? to : from;
    const begin = () => {
      if (moment.value !== i) return;
      current = main;
      if (still) wake();
      else run(main);
    };
    // Without motion there is no play() to keep frames coming, so wait for the exact one.
    const settle = () => {
      if (moment.value !== i) return;
      if (main.seeking) main.addEventListener("seeked", settle, { once: true });
      else if (main.readyState < 2) main.addEventListener("loadeddata", settle, { once: true });
      else {
        drawn = -1;
        begin();
      }
    };
    settle();
    if (!still && main.readyState >= 1) main.play().catch(() => {});
    wake();
  }
  const fit = () => {
    const wide = box.clientWidth > box.clientHeight;
    stage.fit(box, { text: "UBAIDAH NAZRI", size: wide ? 0.054 : 0.08, track: wide ? 0.58 : 0.27, y: wide ? 0.29 : 0.25 });
    drawn = -1;
    held = false;
    wake();
  };
  const resize = new ResizeObserver(fit);
  resize.observe(box);
  document.fonts.load("300 40px Jost", "UBAIDH NZR").then(fit);
  const seen = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible) {
      loop.pause();
      main.pause();
    } else go(moment.value, moment.value);
  });
  seen.observe(box);
  const unwatch = watch(moment, (i, was) => visible && go(i, was));
  stop = () => {
    left = true;
    unwatch();
    cancelAnimationFrame(frame);
    resize.disconnect();
    seen.disconnect();
    for (const v of [loop, main]) {
      v.pause();
      v.removeAttribute("src");
      v.load();
    }
    if (blob) URL.revokeObjectURL(blob);
    stage.dispose();
  };
});
onBeforeUnmount(() => stop());
</script>
<template>
  <div ref="root" class="film" role="img" aria-label="Film of Ubaidah on a green hillside above the sea. He walks in with an orange backpack, looks out, turns, laughs and leaps with his arms wide, then covers the lens with his hand.">
    <img ref="poster" src="/film/open.webp" alt="" width="1600" height="900" fetchpriority="high" />
    <video ref="wait" muted loop playsinline preload="auto"></video>
    <video ref="shot" muted playsinline></video>
    <canvas ref="canvas" :class="{ live }"></canvas>
  </div>
</template>
