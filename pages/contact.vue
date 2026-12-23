<script setup>
import { profile } from "~/data/portfolio";
usePortfolioSeo({
  title: "Let’s connect",
  description:
    "Contact Ubaidah Nazri for a role, a project, or a conversation about software development. Based in Malaysia, UTC+8.",
});
</script>
<template>
  <div>
    <ContactStrip page>
      <p class="lead">For a role, a project, or a conversation about the work.</p>
      <template #after>
        <p class="also">
          You can also find me on
          <a :href="profile.github" target="_blank" rel="noopener noreferrer">GitHub</a>
          and
          <a :href="profile.linkedin" target="_blank" rel="noopener noreferrer">LinkedIn</a>, or read my
          <a :href="profile.resume" target="_blank" rel="noopener noreferrer">resume</a>.
        </p>
      </template>
    </ContactStrip>
  </div>
</template>
