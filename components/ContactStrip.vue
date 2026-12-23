<script setup lang="ts">
defineProps<{ page?: boolean }>();
</script>
<template>
  <section :class="['reach', { 'reach-page': page }]" aria-labelledby="connect-title">
    <component :is="page ? 'h1' : 'h2'" id="connect-title">Let’s connect</component>
    <slot />
    <EmailActions />
    <slot name="after" />
  </section>
</template>
