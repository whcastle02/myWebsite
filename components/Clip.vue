<script setup lang="ts">
import { createStage, type Title } from "~/utils/film";
// A short looping clip, with words in the sky behind him. Give it progress and the words travel past as you scroll.
const props = defineProps<{ name: string; label: string; wide: Title; tall: Title; progress?: number; top?: number; light?: number }>();
const root = ref<HTMLElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
const poster = ref<HTMLImageElement | null>(null);
const film = ref<HTMLVideoElement | null>(null);
const live = ref(false);
let stop = () => {};
onMounted(() => {
  const box = root.value!;
  const video = film.value!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stage = createStage(canvas.value!);
  if (!stage) return;
  const isTall = () => box.clientWidth < box.clientHeight;
  let frame = 0;
  let visible = false;
  let drawn = "";
  let blob = "";
  let gone = false;
  const paint = () => {
    frame = 0;
    if (!visible) return;
    const title = isTall() ? props.tall : props.wide;
    // From just off the right edge to just off the left.
    const shift = title.slide ? -0.96 + (props.progress ?? 0) * (stage.screens + 0.96) : 0;
    const key = `${video.currentTime} ${shift}`;
    if (video.readyState >= 2 && !video.seeking && key !== drawn) {
      drawn = key;
      stage.paint(video, { shift, top: props.top ?? 0.5, light: props.light ?? 1 });
      live.value = true;
    }
    // Until the clip arrives, the still carries the words.
    if (video.readyState < 2 && poster.value?.complete && poster.value.naturalWidth && `still ${shift}` !== drawn) {
      drawn = `still ${shift}`;
      stage.paint(poster.value, { shift, top: props.top ?? 0.5 });
      live.value = true;
    }
    if (!video.paused || (!still && video.readyState < 2)) frame = requestAnimationFrame(paint);
  };
  const wake = () => {
    if (!frame && visible) frame = requestAnimationFrame(paint);
  };
  const fit = () => {
    if (!box.clientWidth) return;
    stage.fit(box, isTall() ? props.tall : props.wide);
    drawn = "";
    wake();
  };
  const play = () => (still ? wake() : video.play().then(wake).catch(wake));
  const resize = new ResizeObserver(fit);
  resize.observe(box);
  document.fonts.load("300 40px Jost", "ABC").then(fit);
  video.addEventListener("seeked", wake);
  poster.value?.addEventListener("load", wake);
  const seen = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (!visible) return video.pause();
      if (!video.hasAttribute("src")) {
        const src = `/film/${props.name}${isTall() ? "-tall" : ""}.mp4`;
        if (!still) video.src = src;
        else {
          // Without motion, hold one good frame.
          video.src = "data:,";
          fetch(src)
            .then((r) => r.blob())
            .then((b) => {
              if (gone) return;
              blob = URL.createObjectURL(b);
              video.preload = "auto";
              video.src = blob;
              video.addEventListener("loadeddata", () => (video.currentTime = 1.32), { once: true });
              video.load();
            })
            .catch(() => {}); // the poster stays
        }
      }
      play();
    },
    { rootMargin: "60% 0px" },
  );
  seen.observe(box);
  const unwatch = watch(() => props.progress, wake);
  stop = () => {
    gone = true;
    unwatch();
    cancelAnimationFrame(frame);
    resize.disconnect();
    seen.disconnect();
    video.pause();
    video.removeAttribute("src");
    video.load();
    if (blob) URL.revokeObjectURL(blob);
    stage.dispose();
  };
});
onBeforeUnmount(() => stop());
</script>
<template>
  <div ref="root" class="film" role="img" :aria-label="label">
    <img ref="poster" :src="`/film/${name}-poster.webp`" alt="" loading="lazy" :style="{ objectPosition: `50% ${(1 - (top ?? 0.5)) * 100}%` }" />
    <video ref="film" muted loop playsinline preload="none"></video>
    <canvas ref="canvas" :class="{ live }"></canvas>
  </div>
</template>
