import { describe, expect, it } from 'vitest';
import { DEFAULT_REPO, renameOldRepo, useStore } from '../src/state/store';

describe('repo rename', () => {
  const base = useStore.getState().settings;
  it.each(['rkowaliszyn/claude-guitar-progresions', 'rkowaliszyn/claude-guitar-progressions-public-pwa'])('switches settings that still use %s and keeps the rest', (repo) => {
    const out = renameOldRepo({ ...base, repo, branch: 'x', volume: 0.2 });
    expect(out).toMatchObject({ repo: DEFAULT_REPO, branch: 'x', volume: 0.2 });
  });
  it('leaves any other repo alone', () => {
    const own = { ...base, repo: 'someone/else' };
    expect(renameOldRepo(own)).toBe(own);
  });
});
