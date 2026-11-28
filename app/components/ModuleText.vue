<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ content: string }>()
const blocks = computed(() => props.content.trim().split(/\n\s*\n/).flatMap(block => block.split(/\r?\n/).map(line => {
  const heading = line.match(/^#{1,6}\s+(.*)$/)
  if (heading) return { text: heading[1], tag: 'h4' }
  const bullet = line.match(/^\s*[-*]\s+(.*)$/)
  if (bullet) return { text: '• ' + bullet[1], tag: 'p' }
  return { text: line, tag: 'p' }
})).filter(row => row.text))
</script>
<template>
  <article class="module-text">
    <component :is="block.tag" v-for="(block, index) in blocks" :key="index">{{ block.text }}</component>
  </article>
</template>

