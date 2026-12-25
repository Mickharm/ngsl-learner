<script setup>
import { computed } from 'vue'
import AudioButton from '@/components/AudioButton.vue'
import RuleLine from './RuleLine.vue'
import { ESSENTIAL_BY_ID } from '@/data/essentials'
import { inlineMd } from '@/lib/format'
import { hasRecorded } from '@/lib/audioTts'
import './teach.css'

/** The whole explanation of a unit of the basics, with its table. */
const props = defineProps({ unit: { type: String, required: true } })
const u = computed(() => ESSENTIAL_BY_ID[props.unit])
const first = cell => cell.split(' ')[0]
</script>

<template>
  <article class="tch">
    <section class="card tch__card">
      <h1 class="tch__title zh"><RuleLine :text="u.title" /></h1>
      <p class="tch__p zh">{{ u.summary }}</p>
      <p v-for="(line, i) in u.intro" :key="i" class="tch__p zh" v-html="inlineMd(line)" />
    </section>

    <section v-if="u.table" class="card tch__card">
      <div class="te__top">
        <span class="eyebrow">{{ u.table.caption }}</span>
        <span v-if="u.table.head.length > 3" class="te__hint zh">← 可左右滑動 →</span>
      </div>
      <div class="scroll-x">
        <table class="te__table">
          <thead><tr><th v-for="(h, i) in u.table.head" :key="i" class="zh">{{ h }}</th></tr></thead>
          <tbody>
            <tr v-for="(row, r) in u.table.rows" :key="r">
              <td v-for="(cell, c) in row" :key="c" :class="{ te__en: /^[A-Za-z$]/.test(cell) }">
                <span>{{ cell }}</span>
                <AudioButton v-if="c === 0 && /^[A-Za-z]/.test(cell) && hasRecorded(first(cell))" :text="first(cell)" size="sm" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="tch__pit">
      <p class="tch__pithead zh">最常錯的地方</p>
      <p v-for="(p, i) in u.pitfalls" :key="i" class="tch__p zh" v-html="inlineMd(p)" />
    </section>
  </article>
</template>

<style scoped>
.te__top { display: flex; align-items: baseline; justify-content: space-between; gap: var(--sp-2); }
.te__hint { font-size: var(--step--2); color: var(--ink-3); }
.te__table { width: 100%; border-collapse: collapse; font-size: var(--step--1); }
.te__table th { position: sticky; top: 0; padding: var(--sp-2) var(--sp-3); text-align: left; font-size: var(--step--2); font-weight: 600; white-space: nowrap; color: var(--ink-2); background: var(--surface-2); }
.te__table td { min-width: 84px; padding: var(--sp-2) var(--sp-3); border-bottom: 1px solid var(--rule); vertical-align: top; }
.te__table td.te__en { font-family: var(--font-word); font-size: var(--step-0); }
.te__table td span { margin-right: 6px; }
.te__table td :deep(.audio) { display: inline-grid; vertical-align: middle; }
</style>
