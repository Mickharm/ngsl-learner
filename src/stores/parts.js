import { defineStore } from 'pinia'
import { UNITS } from '@/data/morphology'
import { lessonKind } from './lessons'

/** Word parts: prefixes, suffixes, roots. */
export const useParts = defineStore('parts', () => lessonKind(UNITS, 'parts'))
