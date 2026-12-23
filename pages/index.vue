<script setup lang="ts">
usePortfolioSeo({
  title: "Software engineer in Malaysia",
  description:
    "Ubaidah Nazri builds web and mobile applications. Explore contributions to Marang Digital, notes on development, and the person behind the work.",
});
// The script. `at` is how far through the scene (0 to 1) each subtitle appears.
const scenes = [
  { key: "film", length: 620, cues: [
    { at: 0, text: "Scroll" },
    { at: 0.13, text: "Quiet, at first." },
    { at: 0.46, text: "Not for long." },
    { at: 0.84, text: "" },
  ] },
  { key: "lake", length: 520, cues: [
    { at: 0.03, text: "I’m Ubaidah." },
    { at: 0.36, text: "I build web and mobile applications." },
    { at: 0.7, text: "Right now, at SIM IT." },
  ] },
  { key: "hike", length: 560, cues: [{ at: 0.04, text: "And when I’m not building, I hike." }] },
];
const refs = ref<HTMLElement[]>([]);
const progress = reactive(scenes.map(() => 0));
const active = ref(0);
const cue = computed(() => {
  const s = scenes[active.value];
  if (!s) return "";
  let text = "";
  for (const c of s.cues) if (progress[active.value] >= c.at) text = c.text;
  return text;
});
let frame = 0;
function measure() {
  frame = 0;
  const h = innerHeight;
  let now = scenes.length;
  refs.value.forEach((el, i) => {
    const b = el.getBoundingClientRect();
    progress[i] = Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - h)));
    if (b.top <= h * 0.35 && b.bottom > h * 0.65) now = i;
  });
  active.value = now;
}
const onScroll = () => {
  if (!frame) frame = requestAnimationFrame(measure);
};
onMounted(() => {
  measure();
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  removeEventListener("scroll", onScroll);
  removeEventListener("resize", onScroll);
});
const software = { text: "SOFTWARE ENGINEER", track: 0.34, slide: true };
</script>
<template>
  <div class="reel">
    <h1 class="sr-only">Ubaidah Nazri</h1>
    <section v-for="(scene, i) in scenes" :key="scene.key" ref="refs" :class="['scene', 'scene-' + scene.key]" :style="{ '--length': scene.length }">
      <div class="frame">
        <Film v-if="scene.key === 'film'" :progress="progress[0]" />
        <Clip v-else-if="scene.key === 'lake'" name="lake" :progress="progress[1]" :top="1" :light="1.32" :wide="{ ...software, size: 0.15, y: 0.4 }" :tall="{ ...software, size: 0.27, y: 0.38 }" label="Film of Ubaidah in spectacles beside a wide lake, wind in his hair, about to speak." />
        <Hike v-else :progress="progress[2]" />
      </div>
      <p v-for="c in scene.cues.filter((c) => c.text && c.text !== 'Scroll')" :key="c.at" class="sr-only">{{ c.text }}</p>
    </section>
    <p class="subtitle" aria-hidden="true"><Transition name="cue"><span v-if="cue" :key="cue">{{ cue }}</span></Transition></p>
    <Credits />
    <ContactStrip />
  </div>
</template>
