<script setup>
import { Copy, Check } from "lucide-vue-next";
import { profile } from "~/data/portfolio";
const status = ref("");
const copied = ref(false);
async function copyEmail() {
  try {
    await navigator.clipboard.writeText(profile.email);
    copied.value = true;
    status.value = "Email copied.";
  } catch {
    copied.value = false;
    status.value = "Your browser blocked copying. Select the address above.";
  }
}
</script>
<template>
  <div class="email-actions">
    <a class="email-address" :href="'mailto:' + profile.email">{{
      profile.email
    }}</a>
    <div class="button-row">
      <a class="button" :href="'mailto:' + profile.email"
        >Email Ubaidah</a
      ><button class="button ghost" type="button" @click="copyEmail">
        <component :is="copied ? Check : Copy" :size="17" aria-hidden="true" />{{
          copied ? "Email copied" : "Copy email"
        }}
      </button>
    </div>
    <p :class="copied ? 'sr-only' : 'copy-status'" role="status">{{ status }}</p>
  </div>
</template>
