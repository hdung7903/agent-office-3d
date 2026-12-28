import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, sanitizeSettings } from '../state/store.ts';
import { activeTheme, applyTheme, PALETTE, themeBackground } from './materials.ts';
import { DEFAULT_THEME, isThemeId, THEMES } from './themes.ts';

afterEach(() => applyTheme(DEFAULT_THEME));

describe('office themes', () => {
  it('starts with the original office', () => {
    expect(DEFAULT_THEME).toBe('office');
    expect(DEFAULT_SETTINGS.theme).toBe('office');
  });

  it('every theme fills the same palette slots with valid colors', () => {
    applyTheme('office');
    const slots = Object.keys(PALETTE).sort();
    for (const id of THEMES) {
      applyTheme(id);
      expect(activeTheme()).toBe(id);
      expect(Object.keys(PALETTE).sort()).toEqual(slots);
      for (const color of Object.values(PALETTE).flat()) expect(color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(themeBackground()).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('going back to the office restores its colors', () => {
    applyTheme('office');
    const before = { ...PALETTE };
    applyTheme('castle');
    expect(PALETTE).not.toEqual(before);
    applyTheme('office');
    expect(PALETTE).toEqual(before);
  });

  it('keeps a stored theme and drops an unknown one', () => {
    expect(isThemeId('castle')).toBe(true);
    expect(isThemeId('constructor')).toBe(false);
    expect(sanitizeSettings({ theme: 'space' }, DEFAULT_SETTINGS).theme).toBe('space');
    expect(sanitizeSettings({ theme: 'volcano' }, DEFAULT_SETTINGS).theme).toBe('office');
    expect(sanitizeSettings({}, DEFAULT_SETTINGS).theme).toBe('office');
  });
});
