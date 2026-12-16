import { ref } from 'vue'

/**
 * A screen that is not a lesson route but runs a drill inside itself (錯題本's drills) asks for the lesson's
 * full height: while this is true the tab bar is hidden, as it is on every lesson (App.vue). The screen sets
 * it back when the drill ends and when it is left (v8.0 QA: at 375×667 the drill's 不知道 sat under the bar).
 */
export const drillFocus = ref(false)
