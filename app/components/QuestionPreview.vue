<script setup lang="ts">
import { CheckCircle2 } from 'lucide-vue-next'
import type { Question } from '~/domain/types'
defineProps<{ question: Question; index: number }>()
</script>
<template>
  <section class="preview-question">
    <h4>Soal Nomor {{ index + 1 }}</h4>
    <p class="question-prompt">{{ question.prompt }}</p>
    <div class="preview-answers">
      <div v-for="(option, choiceIndex) in question.options" :key="choiceIndex" :class="{ correct: choiceIndex === question.answer }">
        <span>{{ String.fromCharCode(65 + choiceIndex) }}</span><strong>{{ option }}</strong><CheckCircle2 v-if="choiceIndex === question.answer" :size="18" aria-label="Jawaban benar" />
      </div>
    </div>
    <div class="explanation"><strong>Pembahasan</strong><p>{{ question.explanation }}</p></div>
  </section>
</template>

