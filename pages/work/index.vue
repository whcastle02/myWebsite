<script setup>
usePortfolioSeo({
  title: "Selected work",
  description:
    "Explore Ubaidah Nazri’s contribution to Marang Digital: web-based management modules, reporting, and support.",
});
</script>
<template>
  <div>
    <Still title="Selected work" />
    <div class="page">
      <ul class="works">
        <li>
          <a href="https://simtrainsystem.com/" target="_blank" rel="noopener noreferrer"><h2>SimTrainSystem</h2></a>
          <p>My job now, at SIM IT. I maintain and improve it, on the web and on mobile.</p>
        </li>
        <li>
          <NuxtLink to="/work/marang-digital"><h2>Marang Digital</h2></NuxtLink>
          <p>A parking app, 2025. At ARAKEN I worked on the management system behind it.</p>
        </li>
      </ul>
    </div>
  </div>
</template>
