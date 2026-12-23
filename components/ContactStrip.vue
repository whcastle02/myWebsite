<script setup lang="ts">
defineProps<{ page?: boolean }>();
const hello = { text: "LET’S CONNECT", slide: false };
</script>
<template>
  <section :class="['reach', { 'reach-page': page }]" aria-labelledby="connect-title">
    <component :is="page ? 'h1' : 'h2'" id="connect-title" class="sr-only">Let’s connect</component>
    <div class="reach-film">
      <Clip name="wave" :wide="{ ...hello, size: 0.048, track: 0.38, y: 0.31 }" :tall="{ ...hello, size: 0.088, track: 0.24, y: 0.33 }" label="Film of Ubaidah on the hillside, waving at the camera with both hands." />
    </div>
    <slot />
    <EmailActions />
    <slot name="after" />
  </section>
</template>
