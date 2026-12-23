<script setup>
defineProps({ posts: { type: Array, required: true } });
</script>
<template>
  <ul class="journal-list">
    <li v-for="post in posts" :key="post._path">
      <NuxtLink :to="post._path">
        <h3>{{ post.title }}</h3>
        <p>{{ post.description }}</p>
        <time :datetime="post.date">{{ formatDate(post.date) }}</time>
      </NuxtLink>
    </li>
  </ul>
</template>
