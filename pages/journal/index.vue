<script setup>
usePortfolioSeo({
  title: "Journal — notes and stories",
  description:
    "Notes on technology, work, life, and adventures from Ubaidah Nazri.",
});
const { data: posts } = await useAsyncData("journal-index", () =>
  queryContent("/journal")
    .where({ status: "published" })
    .sort({ date: -1 })
    .find(),
);
</script>
<template>
  <div>
    <Still title="Notes and stories" />
    <div class="page">
      <JournalList v-if="posts?.length" :posts="posts" />
      <p v-else>No entries yet. New ones will appear here when they’re ready.</p>
    </div>
  </div>
</template>
