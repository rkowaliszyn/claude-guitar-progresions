// Glue between the metronome engine, the store and the highlight. One engine for the whole app.
import { create } from 'zustand';
import { log } from '../lib/log';
import { Metronome, locate } from '../lib/metronome';
import { strumsForBeat } from '../lib/plan';
import { resolveDeck } from './deck';
import { useStore } from './store';

export const metronome = new Metronome();

// Chords follow the live deck, read when each beat is booked (about 0.2 s ahead).
metronome.planBeat = (idx) => {
  const { deck } = useStore.getState();
  return strumsForBeat(resolveDeck(deck), deck.strum.cells, deck.strum.pm, idx);
};

/** Where the highlight is right now. Updated only when the position changes. */
export const usePlayhead = create<{ active: boolean; bar: number; beat: number; step: number }>(() => ({ active: false, bar: 0, beat: 0, step: 0 }));

let startedAt = 0;
let raf = 0;

function loop() {
  // schedule the next frame first: one bad frame must never end the highlight for the rest of the session
  raf = requestAnimationFrame(loop);
  try {
    const s = useStore.getState();
    const p = metronome.playhead();
    if (p) {
      const { bar, beat, step } = locate(p, resolveDeck(s.deck).length, s.deck.strum.cells.length);
      const cur = usePlayhead.getState();
      if (!cur.active || cur.bar !== bar || cur.beat !== beat || cur.step !== step) usePlayhead.setState({ active: true, bar, beat, step });
    }
  } catch (e) {
    log('highlight', String(e));
  }
}

/** Mirror store values into the engine while it runs (tempo, volume, sound, click). */
function syncEngine() {
  const s = useStore.getState();
  metronome.bpm = s.deck.bpm;
  metronome.sound = s.settings.sound;
  metronome.clickOn = s.clickOn;
  metronome.chordsOn = s.chordsOn;
  metronome.setChordVolume(s.settings.chordVolume);
  metronome.setVolume(s.settings.volume);
}
useStore.subscribe(syncEngine);

const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** First play on iOS: the hardware silent switch can mute Web Audio, so tell the user once. */
function iosHint() {
  try {
    if (!isIOS() || localStorage.getItem('rytmy.iosHint')) return;
    localStorage.setItem('rytmy.iosHint', '1');
    useStore.getState().showToast('Jeśli nie słychać metronomu, sprawdź przełącznik dzwonka z boku telefonu.', 7000);
  } catch {
    /* storage unavailable */
  }
}

/** Must run inside a click/tap handler (browsers only start audio after a gesture). */
export function startPlay(): void {
  const s = useStore.getState();
  if (s.playing) return;
  syncEngine();
  metronome.start();
  startedAt = Date.now();
  useStore.getState().ensureHistory();
  useStore.getState().setPlaying(true);
  if (s.settings.autoFull) useStore.getState().setFullscreen(true);
  usePlayhead.setState({ active: false, bar: 0, beat: 0, step: 0 });
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
  log('play', s.deck.bpm + ' BPM');
  iosHint();
}

export function stopPlay(): void {
  const s = useStore.getState();
  if (!s.playing) return;
  metronome.stop();
  cancelAnimationFrame(raf);
  usePlayhead.setState({ active: false, bar: 0, beat: 0, step: 0 });
  const sec = (Date.now() - startedAt) / 1000;
  s.setPlaying(false);
  s.syncHistoryBpm();
  s.setFullscreen(false);
  log('stop po', sec.toFixed(1) + ' s');
  // Stop opens the save panel, unless it was only a moment of testing the tempo.
  if (s.settings.savePanel && sec >= 5) s.setSaveOpen(true);
}

/** While playing: continue from the start of `bar` (0-based). */
export function seekToBar(bar: number): void {
  if (!useStore.getState().playing) return;
  metronome.seekBar(bar);
  log('skok do taktu', String(bar + 1));
}

export const togglePlay = () => (useStore.getState().playing ? stopPlay() : startPlay());
