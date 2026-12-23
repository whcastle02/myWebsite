<script setup lang="ts">
import { drawTitle } from "~/utils/film";
// Three photos from the trail, each in two layers: the place, and him. The words pass between the two.
const props = defineProps<{ progress: number }>();
const root = ref<HTMLElement | null>(null);
const words = ref<HTMLCanvasElement | null>(null);
const screens = ref(2);
const tall = ref(false);
const shots = [
  { src: "jungle", w: 960, h: 1280, alt: "Ubaidah deep in the rainforest with a hiking pack", x: 52, y: 72, at: "52% 100%" },
  { src: "trail", w: 1080, h: 1440, alt: "Ubaidah on a forest road with an orange backpack", x: 57, y: 70, at: "57% 100%" },
  { src: "falls", w: 1000, h: 1000, alt: "Ubaidah at the foot of a tall waterfall in the forest", x: 65, y: 78, at: "68% 50%" },
];
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => 1 - (1 - t) ** 3;
// When each photo opens. Side by side on a wide screen, one over another on a phone.
const opened = (i: number) => (i === 0 ? 1 : ease(clamp((props.progress - (tall.value ? [0, 0.28, 0.6][i] : [0, 0.01, 0.05][i])) / (tall.value ? 0.12 : 0.13))));
// On a phone each photo also closes from below as the next one rises over it.
const boxes = computed(() => shots.map((_, i) => ({ clipPath: `inset(${(1 - opened(i)) * 100}% 0 ${tall.value && i < 2 ? opened(i + 1) * 100 : 0}%)` })));
// The camera pulls back; he is nearer, so he shrinks faster than the forest.
const layer = (i: number, near: boolean) => {
  const [from, to] = tall.value ? [[0, 0.4], [0.26, 0.72], [0.58, 1]][i] : [0, 0.75];
  const left = 1 - ease(clamp((props.progress - from) / (to - from)));
  return { objectPosition: shots[i].at, transformOrigin: `${shots[i].x}% ${shots[i].y}%`, transform: `scale(${1 + left * (near ? 0.26 : 0.09)})` };
};
const slide = computed(() => `translate3d(${(0.96 - props.progress * (screens.value + 0.96)) * 100}cqw,0,0)`);
onMounted(() => {
  const box = root.value!;
  const fit = () => {
    if (!box.clientWidth) return;
    tall.value = box.clientWidth < box.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    screens.value = drawTitle(words.value!, box.clientWidth * dpr, box.clientHeight * dpr, {
      text: "AWAY FROM THE SCREEN",
      size: tall.value ? 0.27 : 0.13,
      track: 0.3,
      y: tall.value ? 0.56 : 0.58,
      slide: true,
    });
  };
  const resize = new ResizeObserver(fit);
  resize.observe(box);
  document.fonts.load("300 40px Jost", "ABC").then(fit);
  onBeforeUnmount(() => resize.disconnect());
});
</script>
<template>
  <div ref="root" class="hike">
    <div class="strip">
      <div v-for="(s, i) in shots" :key="s.src" :style="boxes[i]"><img :src="`/film/${s.src}.webp`" :width="s.w" :height="s.h" :alt="s.alt" loading="lazy" :style="layer(i, false)" /></div>
    </div>
    <canvas ref="words" :style="{ width: screens * 100 + 'cqw', transform: slide }"></canvas>
    <div class="strip" aria-hidden="true">
      <div v-for="(s, i) in shots" :key="s.src" :style="boxes[i]"><img :src="`/film/${s.src}-cut.webp`" :width="s.w" :height="s.h" alt="" loading="lazy" :style="layer(i, true)" /></div>
    </div>
  </div>
</template>
