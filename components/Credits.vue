<script setup lang="ts">
import { profile } from "~/data/portfolio";
</script>
<template>
  <div class="credits">
    <section>
      <h2>Now</h2>
      <dl>
        <div><dt>Junior Software Engineer</dt><dd>SIM IT SDN BHD<small>Since September 2025</small></dd></div>
      </dl>
      <p>I maintain and improve <a href="https://simtrainsystem.com/" target="_blank" rel="noopener noreferrer">SimTrainSystem</a>, on the web and on mobile.</p>
    </section>
    <section>
      <h2>Before</h2>
      <dl>
        <div><dt>Developer Intern</dt><dd>ARAKEN SDN BHD<small>February to August 2025</small></dd></div>
      </dl>
      <p>I worked on the management system behind <NuxtLink to="/work/marang-digital">Marang Digital</NuxtLink>, a parking app.</p>
    </section>
    <section>
      <h2>Studied</h2>
      <dl>
        <div><dt>B.Com.Sc. (Hons), Information Security and Assurance</dt><dd>Universiti Sains Islam Malaysia<small>2022 to 2025</small></dd></div>
      </dl>
    </section>
    <section>
      <h2>Find me</h2>
      <dl>
        <div><dt>Email</dt><dd><a :href="'mailto:' + profile.email">{{ profile.email }}</a></dd></div>
        <div><dt>Code</dt><dd><a :href="profile.github" target="_blank" rel="noopener noreferrer">GitHub</a></dd></div>
        <div><dt>Career</dt><dd><a :href="profile.linkedin" target="_blank" rel="noopener noreferrer">LinkedIn</a></dd></div>
        <div><dt>Writing</dt><dd><NuxtLink to="/journal">Journal</NuxtLink></dd></div>
      </dl>
    </section>
  </div>
</template>
