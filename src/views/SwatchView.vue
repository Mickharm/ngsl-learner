<script setup>
import Bowl from '@/components/ui/Bowl.vue'

/**
 * 畫面樣本 (v7.0.3): the black lacquer button and the matcha glass ball, on
 * demand.
 *
 * Both only appear on the home card at certain moments — the lacquer
 * "看今天的成績" only once the day is done — so after v7.0.2 changed how they
 * are lit there was no way to look at them again on the phone and tell
 * whether the phone was drawing the new build. Here they are drawn live by
 * the same CSS the home card uses, next to two pictures: what they look like
 * from v7.0.2 on, and what v7.0.1 looked like. If the live ones match the
 * second picture, the phone is still running an old build.
 *
 * Public route: it holds nothing of anyone's, and it should open even when
 * the session has lapsed.
 */
/* global __BUILD_SHA__ __APP_VERSION__ */
const version = __APP_VERSION__
const sha = __BUILD_SHA__
const base = import.meta.env.BASE_URL || '/'
</script>

<template>
  <main class="shell sw">
    <header class="sw__head">
      <RouterLink to="/settings" class="sw__back zh">‹ 設定</RouterLink>
      <h1 class="page-title zh">畫面樣本</h1>
      <p class="sw__ver"><span class="zh">這支手機正在跑</span> <b class="num">v{{ version }}</b> · <span class="num">{{ sha }}</span></p>
    </header>

    <section class="card sw__card" data-swatch="live">
      <h2 class="sw__title zh">你的手機現在畫出來的</h2>
      <div class="sw__balls">
        <Bowl :level="0" :size="92"><b class="fig sw__n">0/8</b><small class="zh sw__s">節</small></Bowl>
        <Bowl :level="3 / 8" :size="92"><b class="fig sw__n">3/8</b><small class="zh sw__s">節</small></Bowl>
        <Bowl :level="1" :size="92"><b class="fig sw__n">8/8</b></Bowl>
      </div>
      <button type="button" class="btn btn--primary btn--block zh sw__btn">看今天的成績</button>
    </section>

    <section class="card sw__card">
      <h2 class="sw__title zh">正確的樣子（7.0.2 起）</h2>
      <img class="sw__img" :src="`${base}swatch/now.jpg`" width="1011" height="570" alt="7.0.2 起的玻璃球與黑色按鈕">
      <ul class="sw__list zh">
        <li>黑色按鈕：只有上緣一道很細的亮邊，上半部<b>沒有</b>一條比較亮的光條。</li>
        <li>綠色球：光從抹茶裡透出來，中間偏下最亮、越靠邊越深；左上只有一個小小的反光。</li>
      </ul>
    </section>

    <section class="card sw__card">
      <h2 class="sw__title zh">舊版的樣子（7.0.1 以前）</h2>
      <img class="sw__img" :src="`${base}swatch/old.jpg`" width="1011" height="570" alt="7.0.1 的玻璃球與黑色按鈕">
      <ul class="sw__list zh">
        <li>黑色按鈕上半部有一條較亮的圓角光條。</li>
        <li>綠色球左上一大塊白色光斑，底部還有一塊白色反光。</li>
      </ul>
      <p class="sw__tip zh">上面「你的手機現在畫出來的」如果長得像這張，代表手機還在舊版：回設定按「檢查更新」。</p>
    </section>
  </main>
</template>

<style scoped>
.sw { display: flex; flex-direction: column; gap: var(--sp-4); }
.sw__head { display: flex; flex-direction: column; gap: 3px; margin-bottom: var(--sp-1); }
.sw__back { align-self: flex-start; font-size: var(--step--1); font-weight: 600; color: var(--pen); padding: 4px 0; }
.sw__ver { font-size: var(--step--1); color: var(--ink-2); }
.sw__ver .num { font-family: var(--font-mono); }
.sw__card { display: flex; flex-direction: column; gap: var(--sp-4); padding: var(--sp-5) var(--sp-5) var(--sp-4); border-radius: var(--radius-xl); }
.sw__title { font-size: var(--step-0); font-weight: 700; }
.sw__balls { display: flex; justify-content: space-around; align-items: center; }
.sw__n { display: block; font-size: var(--step-1); line-height: 1; }
.sw__s { display: block; margin-top: 6px; font-size: 11px; line-height: 1; font-weight: 600; letter-spacing: 0.12em; color: var(--ink-2); }
.sw__btn { min-height: 56px; font-size: var(--step-1); }
.sw__img { display: block; width: 100%; height: auto; border-radius: var(--r-control, 14px); box-shadow: 0 0 0 0.5px var(--edge); }
.sw__list { display: flex; flex-direction: column; gap: 6px; padding: 0; list-style: none; font-size: var(--step--1); color: var(--ink-2); line-height: 1.6; }
.sw__list b { color: var(--ink); }
.sw__tip { font-size: var(--step--1); color: var(--ink); line-height: 1.6; }
</style>
