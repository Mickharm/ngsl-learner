import { defineStore } from 'pinia'
import SPELLING from '@/data/spelling-index'
import { lessonKind } from './lessons'

/** v9: how a sound is written. The units themselves are a chunk of their own (data/spelling.js); a day needs only their names. */
export const useSpelling = defineStore('spelling', () => lessonKind(SPELLING, 'spelling'))
