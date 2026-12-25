import { defineStore } from 'pinia'
import ESSENTIALS from '@/data/essentials'
import { lessonKind } from './lessons'

/**
 * The basics. Not gated by vocabulary size: they are what a beginner needs on
 * day one — telling someone they must learn 400 words before they can find
 * out how to say a date would be backwards.
 */
export const useEssentials = defineStore('essentials', () => lessonKind(ESSENTIALS, 'essential'))
