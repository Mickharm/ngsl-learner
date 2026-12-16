<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '@/stores/auth'
import { useToast } from '@/stores/toast'
import { PROFILES } from '@/config'
import PixelFace from '@/components/ui/PixelFace.vue'

/**
 * Two named profiles instead of an email field — this instance is for exactly
 * these two people, so nobody has to remember that "Dai" is spelled
 * dai@ngsl.app; the app knows. Each is shown as their own pixel character
 * (v7), the same two who walk about at the bottom of the home screen.
 *
 * There is no free-form login and no sign-up: accounts are created in
 * Supabase by the owner.
 *
 * The device also remembers who used it last, so a returning learner lands on
 * their own password box rather than the chooser — and with "記住我" left on,
 * on nothing at all, because the auth store signs them back in before this
 * screen is ever reached.
 */

const auth = useAuth()
const router = useRouter()
const route = useRoute()
const toast = useToast()

const picked = ref(null)          // a PROFILES entry, or null on the chooser
const mode = ref('signin')        // signin | signup
const password = ref('')
const remember = ref(true)
const err = ref('')
const pwField = ref(null)

onMounted(() => {
  const last = auth.lastEmail
  const known = PROFILES.find(p => p.email === last)
  if (known) choose(known, { focus: false })
})

const activeEmail = computed(() => picked.value?.email || '')
const activeName = computed(() => picked.value?.name || '')

const canSubmit = computed(() =>
  /.+@.+\..+/.test(activeEmail.value) && password.value.length >= 6 && !auth.busy
)

async function choose (p, { focus = true } = {}) {
  picked.value = p
  mode.value = 'signin'
  err.value = ''
  password.value = ''
  await nextTick()
  if (focus) pwField.value?.focus()
}

function back () {
  picked.value = null
  mode.value = 'signin'
  password.value = ''
  err.value = ''
}


async function submit () {
  err.value = ''
  try {
    if (mode.value === 'signup') {
      const res = await auth.signUp(activeEmail.value, password.value, activeName.value, { remember: remember.value })
      if (!res.session) {
        toast.info('帳號已建立，請重新登入')
        mode.value = 'signin'
        return
      }
      router.push('/setup')
    } else {
      await auth.signIn(activeEmail.value, password.value, { remember: remember.value })
      if (remember.value && !auth.canRemember) {
        toast.info('這個瀏覽器無法安全保存密碼，下次仍需輸入')
      }
      router.push(route.query.next || '/')
    }
  } catch (e) {
    err.value = e.message
  }
}
</script>

<template>
  <main class="login">
    <div v-if="auth.restoring" class="resume">
      <div class="resume__dot" />
      <p class="resume__t zh">正在幫你登入…</p>
    </div>

    <div v-else class="login__inner">
      <!-- the scenery shows through here -->
      <div class="login__sky" :class="{ 'login__sky--short': picked }" aria-hidden="true" />

      <section class="brand">
        <p class="brand__kicker zh">每天一點點的</p>
        <h1 class="brand__title"><span class="staff brand__staff">English</span></h1>
        <p v-if="!picked" class="brand__sub zh">高頻 2801 字・文法・聽力・一到四上課・五到日考卷</p>
      </section>

      <!-- ---------- who is it ---------- -->
      <section v-if="!picked" class="pick">
        <p class="pick__label zh">點你的名字</p>
        <div class="pick__grid">
          <button v-for="p in PROFILES" :key="p.email" class="book" :class="`book--${p.accent}`" @click="choose(p)">
            <PixelFace :who="p.avatar" :size="64" />
            <span class="book__name">{{ p.name }}</span>
          </button>
        </div>
      </section>

      <!-- ---------- password ---------- -->
      <form v-else class="form card" @submit.prevent="submit">
        <header class="who__head">
          <PixelFace :who="picked.avatar" :size="58" />
          <div class="who__meta">
            <div class="who__hi">{{ picked.name }}</div>
            <div class="who__mail">{{ picked.email }}</div>
          </div>
          <button type="button" class="btn btn--quiet btn--sm zh" @click="back">換人</button>
        </header>

        <p v-if="mode === 'signup'" class="first zh">第一次使用：自己設定一組密碼（至少 6 個字），之後就用它登入。建立後會先做一個 5 分鐘的程度測驗。</p>

        <div class="field">
          <label class="label" for="pw">密碼</label>
          <input
            id="pw" ref="pwField" v-model="password" class="input" type="password"
            :autocomplete="mode === 'signup' ? 'new-password' : 'current-password'" :placeholder="mode === 'signup' ? '至少 6 個字元' : ''" required minlength="6"
          >
        </div>

        <label class="remember" :class="{ 'remember--off': !auth.canRemember }">
          <button
            type="button" class="toggle" :data-on="String(remember && auth.canRemember)"
            :aria-pressed="remember" :disabled="!auth.canRemember"
            @click="remember = !remember"
          />
          <span class="remember__txt">
            <span class="remember__t zh">在這台裝置記住我</span>
            <span class="remember__d zh">
              {{ auth.canRemember
                ? '下次打開直接進入，不用再輸入密碼。密碼加密後存在這台裝置。'
                : '這個瀏覽器不支援安全保存（無痕模式？），每次仍需輸入密碼。' }}
            </span>
          </span>
        </label>

        <p v-if="err" class="err zh">{{ err }}</p>

        <button class="btn btn--primary btn--block zh" type="submit" :disabled="!canSubmit">
          {{ auth.busy ? '處理中…' : (mode === 'signup' ? '建立帳號' : '進入') }}
        </button>

        <button
          v-if="picked?.firstUse"
          type="button" class="btn btn--quiet btn--sm btn--block zh"
          @click="mode = mode === 'signup' ? 'signin' : 'signup'; err = ''"
        >
          {{ mode === 'signup' ? '我已經有帳號，回到登入' : '第一次使用？設定密碼、建立帳號' }}
        </button>
      </form>

      <p class="hint zh">進度存在雲端，換手機、換瀏覽器都接得上。每個人的進度完全獨立。</p>
    </div>
  </main>
</template>

<style scoped>
.login {
  min-height: 100dvh;
  display: flex; justify-content: center;
  padding: calc(env(safe-area-inset-top) + var(--sp-4)) var(--sp-5) calc(env(safe-area-inset-bottom) + 190px);
}
.login__inner { width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: var(--sp-3); }
/* room for the temple, the pagoda and the deer above the words; less on a short screen, as the scene moves up with it.
   v8.0: 24 pt less than before, and the name cards tighter, so the cards end above the characters' fog (≤ 600 pt on an 844 pt screen) */
.login__sky { height: calc(274px + clamp(-60px, (100dvh - 844px) / 2, 0px)); margin-bottom: calc(var(--sp-4) * -1); }
/* the password step is a taller card than the names: 125 pt less sky and no subtitle (it would sit on the
   temple), so 進入 and the note under the toggle stand above the characters' fog, on a 667 pt screen too (v8.0 QA) */
.login__sky--short { height: calc(149px + clamp(-60px, (100dvh - 844px) / 2, 0px)); }

.brand { display: flex; flex-direction: column; gap: 4px; }
/* on a short screen the words start on the scene's grass: a breath of paper around them */
.brand__kicker, .brand__sub { text-shadow: 0 0 6px rgba(250, 246, 236, 0.95), 0 0 2px rgba(250, 246, 236, 0.9); }
/* the kicker sits on the scene's torii and grass: a small paper tab under it, not only a halo */
.brand__kicker { font-size: var(--step-0); font-weight: 600; color: var(--ink-2); align-self: flex-start; padding: 1px 10px; border-radius: 999px; background: rgba(250, 246, 236, 0.86); box-shadow: 0 0 0 1px rgba(192, 150, 63, 0.35); }
.brand__title { line-height: 1; }
.brand__staff { font-size: clamp(2.7rem, 13vw, 3.4rem); font-weight: 700; }
/* one line: the name cards above the characters' fog (v8.0) */
.brand__sub { font-size: var(--step--1); color: var(--ink-2); margin-top: 2px; line-height: 1.6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.pick { display: flex; flex-direction: column; gap: var(--sp-2); }
.pick__label { font-size: var(--step--1); font-weight: 600; color: var(--ink-2); }
.pick__grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--sp-2); }
.book { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: var(--sp-3) var(--sp-2); border-radius: var(--radius-xl); transition: transform 0.45s var(--spring); }
.book:active { transform: scale(0.96); }
.book__name { font-family: var(--font-word); font-size: var(--step-2); font-weight: 700; }

.form { display: flex; flex-direction: column; gap: var(--sp-4); padding: var(--sp-5); }
.who__head { display: flex; align-items: center; gap: var(--sp-3); }
.who__meta { flex: 1; min-width: 0; }
.who__hi { font-family: var(--font-word); font-size: var(--step-2); font-weight: 700; line-height: 1.2; }
.who__mail { font-size: var(--step--2); color: var(--ink-3); }
.remember { display: flex; align-items: flex-start; gap: var(--sp-3); }
.remember--off { opacity: 0.6; }
.remember__txt { display: flex; flex-direction: column; gap: 2px; }
.remember__t { font-weight: 600; font-size: var(--step--1); }
.remember__d { font-size: var(--step--2); color: var(--ink-2); line-height: 1.55; }
.err { color: var(--redpen); font-size: var(--step--1); background: var(--redpen-wash); padding: 10px 14px; border-radius: var(--r-inset); }
.hint { font-size: var(--step--2); color: var(--ink-3); line-height: 1.6; }

.resume { margin: auto; display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); }
.resume__dot { width: 14px; height: 14px; border-radius: 50%; background: var(--gold); animation: pulse 1s ease-in-out infinite; }
.resume__t { color: var(--ink-2); font-size: var(--step--1); }
@keyframes pulse { 50% { transform: scale(1.6); opacity: 0.4; } }
</style>
