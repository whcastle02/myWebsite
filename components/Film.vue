<script setup lang="ts">
import { createStage, type Title } from "~/utils/film";
import { openFrames } from "~/utils/frames";
// Film that moves with the scroll, with words in the sky behind him. Nothing plays by itself.
const props = defineProps<{
  name: string;
  count: number;
  progress: number;
  map: number[][]; // [progress, frame] pairs: which frame belongs to which moment
  still: string;
  label: string;
  wide: Title;
  tall: Title;
  top?: number;
  light?: number;
  dark?: number; // progress at which it starts to fade to black
}>();
const root = ref<HTMLElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
const poster = ref<HTMLImageElement | null>(null);
const live = ref(false);
const goal = computed(() => {
  const m = props.map;
  const p = props.progress;
  for (let i = 1; i < m.length; i++) if (p <= m[i][0]) return m[i - 1][1] + ((m[i][1] - m[i - 1][1]) * Math.max(0, p - m[i - 1][0])) / (m[i][0] - m[i - 1][0]);
  return m[m.length - 1][1];
});
let stop = () => {};
onMounted(() => {
  const box = root.value!;
  const stage = createStage(canvas.value!);
  if (!stage) return;
  const isTall = () => box.clientWidth < box.clientHeight;
  let film: ReturnType<typeof openFrames> | null = null;
  let frame = 0;
  let visible = false;
  let at = goal.value;
  let last = 0;
  let drawn = "";
  const paint = (now: number) => {
    frame = 0;
    if (!visible) return;
    const dt = Math.min(64, now - last || 16);
    last = now;
    // Follow the scroll, and always come to rest on a whole frame so it is sharp when still.
    const rest = Math.round(goal.value);
    const gap = goal.value - at;
    const target = Math.abs(gap) < 0.6 ? rest : goal.value;
    at += (target - at) * (1 - Math.exp(-dt / 55));
    if (Math.abs(target - at) < 0.02) at = target;
    const base = Math.floor(at);
    const title = isTall() ? props.tall : props.wide;
    const look = {
      top: props.top ?? 0.5,
      light: props.light ?? 1,
      // From just off the right edge to just off the left.
      shift: title.slide ? -0.96 + props.progress * (stage.screens + 0.96) : 0,
      black: props.dark ? Math.min(1, Math.max(0, (props.progress - props.dark) / (0.985 - props.dark))) : 0,
    };
    film?.want(Math.min(props.count - 1, Math.round(at)), Math.sign(gap));
    const a = film?.get(base);
    const b = a && a.key === base ? film!.get(base + 1) : null;
    const f = at - base;
    const mix = b?.key === base + 1 ? f * f * (3 - 2 * f) : 0;
    const img = poster.value;
    const key = `${a?.key} ${mix.toFixed(3)} ${look.shift.toFixed(5)} ${look.black.toFixed(3)}`;
    if (key !== drawn) {
      if (a) {
        stage.paint(a, { ...look, next: b, mix });
        live.value = true;
        drawn = key;
      } else if (img?.complete && img.naturalWidth) {
        stage.paint({ source: img, key: -2 }, { ...look, raw: true });
        live.value = true;
        drawn = key;
      }
    }
    if (at !== target) wake();
    else last = 0;
  };
  function wake() {
    if (!frame && visible) frame = requestAnimationFrame(paint);
  }
  let shape = "";
  const open = () => {
    const next = isTall() ? "-tall" : "";
    if (film && shape === next) return;
    film?.close();
    shape = next;
    film = openFrames(`/film/${props.name}${next}.mp4`, props.count, () => {
      drawn = "";
      wake();
    });
  };
  const fit = () => {
    if (!box.clientWidth) return;
    stage.fit(box, isTall() ? props.tall : props.wide);
    if (film) open();
    drawn = "";
    wake();
  };
  const resize = new ResizeObserver(fit);
  resize.observe(box);
  document.fonts.load("300 40px Jost", "ABC").then(fit);
  poster.value?.addEventListener("load", wake);
  const seen = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (!visible) return;
      open();
      at = goal.value;
      wake();
    },
    { rootMargin: "150% 0px" },
  );
  seen.observe(box);
  const unwatch = watch(() => props.progress, wake);
  stop = () => {
    unwatch();
    cancelAnimationFrame(frame);
    resize.disconnect();
    seen.disconnect();
    film?.close();
    stage.dispose();
  };
});
onBeforeUnmount(() => stop());
</script>
<template>
  <div ref="root" class="film" role="img" :aria-label="label">
    <img ref="poster" :src="`/film/${still}.webp`" alt="" :style="{ objectPosition: `50% ${(1 - (top ?? 0.5)) * 100}%` }" />
    <canvas ref="canvas" :class="{ live }"></canvas>
  </div>
</template>
