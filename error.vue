<script setup>
const props = defineProps({ error: Object });
useHead({
  title: "Page unavailable | Ubaidah Nazri",
  meta: [{ name: "robots", content: "noindex" }],
});
</script>
<template>
  <NuxtLayout>
    <Still src="sea" :title="error?.statusCode === 404 ? 'Lost at sea' : 'Rough water'" at="50% 38%" />
    <div class="page">
      <p class="lead">
        {{
          error?.statusCode === 404
            ? "There’s no page at this address. It may have moved, or the story isn’t published yet."
            : "Something went wrong on this page. Reload it, or start again from home."
        }}
      </p>
      <p><a href="/">Back to the start</a></p>
    </div>
  </NuxtLayout>
</template>
