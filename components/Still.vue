<script setup lang="ts">
defineProps<{ src?: string; title: string; alt?: string; at?: string }>();
</script>
<template>
  <header :class="['still', { plain: !src }]">
    <img v-if="src" :src="`/film/${src}.webp`" :alt="alt ?? ''" :style="{ objectPosition: at ?? '50% 50%' }" fetchpriority="high" />
    <h1>{{ title }}</h1>
  </header>
</template>
