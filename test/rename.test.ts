import { describe, expect, it } from 'vitest';
import { DEFAULT_REPO, renameOldRepo, useStore } from '../src/state/store';

describe('repo rename', () => {
  const base = useStore.getState().settings;
  it('switches settings that still use the old name and keeps the rest', () => {
    const out = renameOldRepo({ ...base, repo: 'rkowaliszyn/claude-guitar-progresions', branch: 'x', volume: 0.2 });
    expect(out).toMatchObject({ repo: DEFAULT_REPO, branch: 'x', volume: 0.2 });
  });
  it('leaves any other repo alone', () => {
    const own = { ...base, repo: 'someone/else' };
    expect(renameOldRepo(own)).toBe(own);
  });
});
