<script setup lang="ts">
import * as MyTraceLight from '@mytracelight/nuxt';
import { onMounted, ref } from 'vue';

const route = ref<string>();

onMounted(() => {
  route.value = MyTraceLight.resolveCurrentRoute() ?? 'unresolved';
});
</script>

<template>
  <div id="resolved-route">{{ route }}</div>
</template>
