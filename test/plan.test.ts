import { describe, expect, it } from 'vitest';
import { strumsForBeat } from '../src/lib/plan';
import { parseStrumText } from '../src/lib/strums';
import { resolveBars } from '../src/lib/theory';

const bars = resolveBars('A', 'aeolian', [[1], [6, 4], [4], [1]]); // Am | F Dm | Dm | Am
const cells = parseStrumText('D-du-udu')!; // 1 . 2 & . & 4 &  (8 cells, 2 per beat)

describe('strumsForBeat', () => {
  it('plays the hits that fall inside each beat with their offsets', () => {
    expect(strumsForBeat(bars, cells, false, 0)).toEqual([{ offset: 0, hit: 'D', pc: 9, pm: false }]);
    expect(strumsForBeat(bars, cells, false, 1)).toEqual([{ offset: 0, hit: 'd', pc: 9, pm: false }, { offset: 0.5, hit: 'u', pc: 9, pm: false }]);
    expect(strumsForBeat(bars, cells, false, 2)).toEqual([{ offset: 0.5, hit: 'u', pc: 9, pm: false }]);
  });
  it('switches chord inside a split bar and wraps around the progression', () => {
    // bar 2 is "F Dm": beats 0-1 are F (pc 5), beats 2-3 are Dm (pc 2)
    expect(strumsForBeat(bars, cells, false, 4)[0].pc).toBe(5);
    expect(strumsForBeat(bars, cells, false, 5)[0].pc).toBe(5);
    expect(strumsForBeat(bars, cells, false, 6)[0]?.pc ?? 2).toBe(2);
    expect(strumsForBeat(bars, cells, false, 16)[0].pc).toBe(9); // lap 2 starts again on Am
  });
  it('supports 16-cell grids and palm mute', () => {
    const c16 = parseStrumText('Dddd'.padEnd(16, '-'))!;
    const ev = strumsForBeat(bars, c16, true, 0);
    expect(ev.map((e) => e.offset)).toEqual([0, 0.25, 0.5, 0.75]);
    expect(ev.every((e) => e.pm)).toBe(true);
    expect(strumsForBeat(bars, c16, true, 1)).toEqual([]);
  });
  it('is empty for empty input', () => {
    expect(strumsForBeat([], cells, false, 0)).toEqual([]);
  });
});
