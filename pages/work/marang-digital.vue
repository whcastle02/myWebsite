<script setup>
import { bays, marang } from "~/data/portfolio";
usePortfolioSeo({
  title: "Marang Digital contribution",
  description:
    "My internship contribution to Marang Digital at ARAKEN: compound management, reporting queries, UI updates, deployments, and support.",
});
</script>
<template>
  <div>
    <Still title="Marang Digital" />
    <div class="page">
      <p class="lead">
        Marang Digital is a parking app. I worked on the management system
        behind it, as a developer intern in the ARAKEN team, from February to
        August 2025.
      </p>
      <ul class="parts">
        <li v-for="bay in bays" :key="bay.sign">
          <h2>{{ bay.title }}</h2>
          <p>{{ bay.text }}</p>
        </li>
      </ul>
      <p>
        See the public product:
        <a :href="marang.website" target="_blank" rel="noopener noreferrer">website</a>,
        <a :href="marang.android" target="_blank" rel="noopener noreferrer">Google Play</a>,
        <a :href="marang.ios" target="_blank" rel="noopener noreferrer">App Store</a>
        or
        <a :href="marang.huawei" target="_blank" rel="noopener noreferrer">AppGallery</a>.
      </p>
      <p class="small">
        This was my part of a larger team product. No private screens, records
        or performance figures are shown.
      </p>
    </div>
  </div>
</template>
