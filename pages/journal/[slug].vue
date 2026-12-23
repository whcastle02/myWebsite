<script setup>
const route = useRoute();
const { data: post } = await useAsyncData("journal-" + route.params.slug, () =>
  queryContent("/journal/" + route.params.slug)
    .where({ status: "published" })
    .findOne(),
);
if (!post.value)
  throw createError({
    statusCode: 404,
    statusMessage: "This story is not available",
  });
usePortfolioSeo({
  title: () => post.value.title,
  description: () => post.value.description,
  ogType: "article",
});
const minutes = computed(() => {
  const text = (node) =>
    node.type === "text"
      ? node.value
      : (node.children || []).map(text).join(" ");
  const words = text(post.value?.body || {})
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
});
</script>
<template>
  <article v-if="post">
    <Still :title="post.title" />
    <div class="page">
      <p class="small">
        <time :datetime="post.date">{{ formatDate(post.date) }}</time
        >, {{ minutes }} min read
      </p>
      <ContentRenderer :value="post" class="article-content" />
      <p><NuxtLink to="/journal">All notes and stories</NuxtLink></p>
    </div>
  </article>
</template>
