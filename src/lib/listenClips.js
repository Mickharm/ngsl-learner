/**
 * v9 — the clips as the app loads them. The texts are a chunk of their own, and the scenes of the series (level 3)
 * come with the whole series: they are fetched only for somebody who has climbed near them.
 */
import { dealClips, sceneClips, soundsOf, levelOf } from './listenLadder.js'

// a glob, not an import: a build without the scenes is a build without level 3
const SCENES = Object.values(import.meta.glob('../data/clips-series.js'))[0]

/**
 * Every clip this learner can be given.
 * @param {{ lv?:number, watched?:object }} a  lv: the highest level asked for · watched: session.seriesLog
 */
export async function loadClips ({ lv = 1, watched = {} } = {}) {
  const clips = (await import('@/data/clips')).default
  if (lv < 2 || !SCENES || !Object.values(watched).some(e => e?.stars >= 1)) return clips
  try {
    const [scenes, series] = await Promise.all([SCENES(), import('@/data/series')])
    return [...clips, ...sceneClips(scenes.default, series.default, watched)]
  } catch { return clips }      // offline, or just after a deploy: the shorter ones do for today
}

/**
 * What today's station will play, to be fetched ahead (session.warmDayAudio): the lines; and when the rest of the
 * day is in, the words that were not said — they are heard only when tapped.
 * @param {object} a  session.listenDeal(), and `kept`: the station as far as it was played
 */
export async function listenAhead ({ listen, day, watched, skip, kept }) {
  const clips = await loadClips({ lv: Math.max(levelOf(listen), kept?.lv || 0), watched })
  const picks = kept?.picks ? kept.picks.slice(kept.at) : dealClips({ clips, listen, day, skip })
  const today = picks.map(p => clips.find(c => c.id === p.id)).filter(Boolean)
  return { first: today.flatMap(soundsOf), later: today.flatMap(c => c.decoys) }
}
