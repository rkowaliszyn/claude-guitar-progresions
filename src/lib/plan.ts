// Which strums fall inside one metronome beat. Pure, so it can be tested without audio.
import type { Hit } from './strums';
import { chordIndexAt, type BarChords } from './theory';

export interface StrumEvent {
  /** position inside the beat, 0..1 */
  offset: number;
  hit: 'D' | 'd' | 'u';
  /** root pitch class 0-11 */
  pc: number;
  pm: boolean;
}

/** Strums to play during beat number `beatIdx` (counted from the start, 4 beats per bar). */
export function strumsForBeat(bars: readonly BarChords[], cells: readonly Hit[], pm: boolean, beatIdx: number): StrumEvent[] {
  if (!bars.length || !cells.length) return [];
  const bar = bars[Math.floor(beatIdx / 4) % bars.length];
  const beat = beatIdx % 4;
  const chord = bar.chords[chordIndexAt(bar.chords.length, beat)];
  if (!chord || chord.rest) return [];
  const per = cells.length / 4;
  const out: StrumEvent[] = [];
  for (let k = 0; k < per; k++) {
    const hit = cells[beat * per + k];
    if (hit && hit !== '-') out.push({ offset: k / per, hit, pc: chord.pc, pm });
  }
  return out;
}
