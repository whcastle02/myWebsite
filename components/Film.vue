<script setup lang="ts">
import { createStage, type Title } from "~/utils/film";
// The film plays on its own. Only the words move with the scroll, in the sky behind him.
const props = defineProps<{
  name: string;
  still: string;
  label: string;
  progress: number;
  playing: boolean;
  wide: Title;
  tall: Title;
  fromMiddle?: boolean;
  top?: number;
  light?: number;
}>();
const root = ref<HTMLElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
const poster = ref<HTMLImageElement | null>(null);
const film = ref<HTMLVideoElement | null>(null);
const live = ref(false);
let stop = () => {};
onMounted(() => {
  const box = root.value!;
  const video = film.value!;
  const stage = createStage(canvas.value!);
  if (!stage) return;
  const isTall = () => box.clientWidth < box.clientHeight;
  let frame = 0;
  let visible = false;
  let fresh = true; // the film has moved on since the last drawing
  let drawn = "";
  const paint = () => {
    frame = 0;
    if (!visible) return;
    const shift = stage.travel(props.progress, !!props.fromMiddle);
    const look = { shift, top: props.top ?? 0.5, light: props.light ?? 1 };
    const img = poster.value;
    const key = shift.toFixed(5);
    if (video.readyState >= 2) {
      if (fresh || key !== drawn) {
        stage.paint(video, { ...look, fresh });
        fresh = false;
        drawn = key;
        live.value = true;
      }
    } else if (drawn !== "still" + key && img?.complete && img.naturalWidth) {
      stage.paint(img, look);
      drawn = "still" + key;
      live.value = true;
      fresh = true;
    }
  };
  const wake = () => {
    if (!frame && visible) frame = requestAnimationFrame(paint);
  };
  // Draw once for every new frame of film.
  // On a slow device, draw less detail and every other frame, so scrolling stays smooth.
  let ticking = false;
  let detail = 1;
  let gap = 20;
  let before = 0;
  let turn = 0;
  const tick = (now: number) => {
    ticking = false;
    if (before && now - before < 400) gap += (now - before - gap) * 0.08;
    before = now;
    turn++;
    if (detail > 0.5 && turn > 30 && gap > 36) {
      detail = detail === 1 ? 0.7 : 0.5;
      turn = 0;
      gap = 20;
      stage.fit(box, isTall() ? props.tall : props.wide, detail);
      drawn = "";
    }
    if (detail === 1 || turn % 2) {
      fresh = true;
      wake();
    }
    follow();
  };
  const follow = () => {
    if (ticking || video.paused || !visible) return;
    ticking = true;
    if ("requestVideoFrameCallback" in video) video.requestVideoFrameCallback(tick);
    else requestAnimationFrame(tick);
  };
  const renew = () => {
    fresh = true;
    wake();
  };
  const run = () => {
    if (visible && props.playing) video.play().then(follow).catch(wake);
    else video.pause();
  };
  let shape = "";
  const open = () => {
    const next = isTall() ? "-tall" : "";
    if (video.hasAttribute("src") && shape === next) return;
    shape = next;
    video.src = `/film/${props.name}${next}.mp4`;
    video.load();
  };
  const fit = () => {
    if (!box.clientWidth) return;
    stage.fit(box, isTall() ? props.tall : props.wide, detail);
    if (video.hasAttribute("src")) {
      open();
      run();
    }
    renew();
    drawn = "";
  };
  const resize = new ResizeObserver(fit);
  resize.observe(box);
  document.fonts.load("300 40px Jost", "ABC").then(fit);
  for (const event of ["loadeddata", "seeked"]) video.addEventListener(event, renew);
  video.addEventListener("playing", follow);
  poster.value?.addEventListener("load", wake);
  // Phones that save power only allow film after a touch.
  const touched = () => video.paused && run();
  addEventListener("touchend", touched, { passive: true });
  const seen = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        open();
        wake();
      }
      run();
    },
    { rootMargin: "40% 0px" },
  );
  seen.observe(box);
  const unwatch = [watch(() => props.progress, wake), watch(() => props.playing, run)];
  stop = () => {
    unwatch.forEach((u) => u());
    removeEventListener("touchend", touched);
    cancelAnimationFrame(frame);
    resize.disconnect();
    seen.disconnect();
    video.pause();
    video.removeAttribute("src");
    video.load();
    stage.dispose();
  };
});
onBeforeUnmount(() => stop());
</script>
<template>
  <div ref="root" class="film" role="img" :aria-label="label">
    <img ref="poster" :src="`/film/${still}.webp`" alt="" :style="{ objectPosition: `50% ${(1 - (top ?? 0.5)) * 100}%` }" />
    <video ref="film" muted loop playsinline preload="auto"></video>
    <canvas ref="canvas" :class="{ live }"></canvas>
  </div>
</template>
