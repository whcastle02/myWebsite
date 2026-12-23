<script setup>
import { profile } from "~/data/portfolio";
const { openPreferences } = usePrivacyPreferences();
</script>
<template>
  <footer class="site-footer">
    <div class="wrap">
      <span>© {{ new Date().getFullYear() }} Ubaidah Nazri</span>
      <nav aria-label="Elsewhere">
        <a :href="profile.github" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a :href="profile.linkedin" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a :href="profile.resume" target="_blank" rel="noopener noreferrer"
          >Resume<span class="sr-only"> (opens in a new tab)</span></a
        >
        <NuxtLink to="/privacy">Privacy / <span lang="ms">Privasi</span></NuxtLink>
        <button type="button" @click="openPreferences">
          Privacy choices / <span lang="ms">Pilihan privasi</span>
        </button>
      </nav>
    </div>
  </footer>
</template>
