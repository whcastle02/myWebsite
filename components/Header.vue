<script setup>
import { profile, navigation } from "~/data/portfolio";
</script>
<template>
  <header class="site-header">
    <NuxtLink to="/" class="brand" aria-label="Ubaidah Nazri, home">Ubaidah Nazri</NuxtLink>
    <nav aria-label="Main navigation">
      <NuxtLink v-for="item in navigation" :key="item.to" :to="item.to">{{
        item.label
      }}</NuxtLink>
    </nav>
    <a class="resume" :href="profile.resume" target="_blank" rel="noopener noreferrer"
      >Resume<span class="sr-only"> (opens in a new tab)</span></a
    >
  </header>
</template>
