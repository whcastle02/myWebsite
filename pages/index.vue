<script setup lang="ts">
usePortfolioSeo({
  title: "Software engineer in Malaysia",
  description:
    "Ubaidah Nazri builds web and mobile applications. Explore contributions to Marang Digital, notes on development, and the person behind the work.",
});
// The script. `at` is how far through the scene (0 to 1) each subtitle appears.
const scenes = [
  { key: "film", length: 640, cues: [
    { at: 0, text: "Software engineer in Malaysia", small: "Scroll" },
    { at: 0.15, text: "Quiet, at first." },
    { at: 0.56, text: "Not for long." },
    { at: 0.93, text: "" },
  ] },
  { key: "lake", length: 440, cues: [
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
  const s: { cues: { at: number; text: string; small?: string }[] } | undefined = scenes[active.value];
  return s?.cues.filter((c) => progress[active.value] >= c.at).pop();
});
// The scroll sets a goal and the film glides to it, so a mouse wheel feels as smooth as a finger.
const goals = scenes.map(() => 0);
let frame = 0;
let last = 0;
let glide = true;
function measure() {
  const h = innerHeight;
  let now = scenes.length;
  refs.value.forEach((el, i) => {
    const b = el.getBoundingClientRect();
    goals[i] = Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - h)));
    if (b.top <= h * 0.35 && b.bottom > h * 0.65) now = i;
  });
  active.value = now;
}
function step(now: number) {
  frame = 0;
  const pull = glide ? 1 - Math.exp(-Math.min(64, now - last || 16) / 95) : 1;
  last = now;
  measure();
  let moving = false;
  goals.forEach((g, i) => {
    const left = g - progress[i];
    // A scene that is out of sight has nothing to glide through.
    if (Math.abs(left) < 0.0002 || Math.abs(i - active.value) > 1) progress[i] = g;
    else {
      progress[i] += left * pull;
      moving = true;
    }
  });
  if (moving) frame = requestAnimationFrame(step);
  else last = 0;
}
const onScroll = () => {
  if (!frame) frame = requestAnimationFrame(step);
};
onMounted(() => {
  glide = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  measure();
  goals.forEach((g, i) => (progress[i] = g));
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  removeEventListener("scroll", onScroll);
  removeEventListener("resize", onScroll);
});
const name = { text: "UBAIDAH NAZRI" };
const software = { text: "SOFTWARE ENGINEER", track: 0.34, slide: true };
</script>
<template>
  <div class="reel">
    <h1 class="sr-only">Ubaidah Nazri</h1>
    <section v-for="(scene, i) in scenes" :key="scene.key" ref="refs" :class="['scene', 'scene-' + scene.key]" :style="{ '--length': scene.length }">
      <div class="frame">
        <Film v-if="scene.key === 'film'" name="walk" still="open" :count="184" :progress="progress[0]" :map="[[0.03, 0], [0.4, 78], [0.5, 80], [0.86, 183]]" :dark="0.92" :wide="{ ...name, size: 0.054, track: 0.58, y: 0.29 }" :tall="{ ...name, size: 0.08, track: 0.27, y: 0.25 }" label="Film of Ubaidah on a green hillside above the sea. He walks in with an orange backpack, looks out, turns, laughs and leaps with his arms wide." />
        <Film v-else-if="scene.key === 'lake'" name="talk" still="lake-poster" :count="90" :progress="progress[1]" :map="[[0, 0], [1, 89]]" :top="1" :light="1.32" :wide="{ ...software, size: 0.15, y: 0.4 }" :tall="{ ...software, size: 0.27, y: 0.38 }" label="Film of Ubaidah in spectacles beside a wide lake, wind in his hair, about to speak." />
        <Hike v-else :progress="progress[2]" />
      </div>
      <p v-for="c in scene.cues.filter((c) => c.text)" :key="c.at" class="sr-only">{{ c.text }}</p>
    </section>
    <p class="subtitle" aria-hidden="true"><Transition name="cue"><span v-if="cue?.text" :key="cue.text">{{ cue.text }}<small v-if="cue.small">{{ cue.small }}</small></span></Transition></p>
    <Credits />
    <ContactStrip />
  </div>
</template>
