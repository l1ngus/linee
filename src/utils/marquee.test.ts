import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceMarqueeOffset,
  computeMarqueeFontSizePx,
  computeSpeedPxPerSec,
  computeStageLayout,
  computeStageSafeInsets,
  isLightHexColor,
} from './marqueeMath';
import {
  createEmptyPresetDraft,
  deletePresetById,
  loadPresets,
  savePresets,
  STORAGE_KEY,
  upsertPreset,
} from './storage';
import { MAX_SPEED, MIN_SPEED } from '../types/marquee';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

test('computeStageLayout rotates 90deg on portrait and 0deg on landscape', () => {
  const portrait = computeStageLayout(390, 844);
  assert.equal(portrait.isPortraitRotated, true);
  assert.equal(portrait.rotationDeg, 90);
  assert.equal(portrait.stageWidth, 844);
  assert.equal(portrait.stageHeight, 390);

  const landscape = computeStageLayout(844, 390);
  assert.equal(landscape.isPortraitRotated, false);
  assert.equal(landscape.rotationDeg, 0);
  assert.equal(landscape.stageWidth, 844);
  assert.equal(landscape.stageHeight, 390);
});

test('computeStageSafeInsets preserves Dynamic Island inset and removes free-edge inset in both rotated and landscape modes', () => {
  const rotated = computeStageSafeInsets(true, {
    top: 59,
    right: 0,
    bottom: 34,
    left: 0,
  });
  assert.deepEqual(rotated, {
    left: 59,
    right: 0,
    top: 0,
    bottom: 0,
  });

  // iPhone turned counter-clockwise (90deg): Dynamic Island on left, free edge on right
  const landscapePrimary = computeStageSafeInsets(
    false,
    {
      top: 0,
      right: 59,
      bottom: 21,
      left: 59,
    },
    90
  );
  assert.deepEqual(landscapePrimary, {
    left: 59,
    right: 0,
    top: 0,
    bottom: 21,
  });

  // iPhone turned clockwise (270 / -90deg): Dynamic Island on right, free edge on left
  const landscapeSecondary = computeStageSafeInsets(
    false,
    {
      top: 0,
      right: 59,
      bottom: 21,
      left: 59,
    },
    -90
  );
  assert.deepEqual(landscapeSecondary, {
    left: 0,
    right: 59,
    top: 0,
    bottom: 21,
  });
});

test('advanceMarqueeOffset moves right-to-left and loops cleanly off left edge', () => {
  const next = advanceMarqueeOffset({
    currentX: 500,
    trackWidth: 800,
    textWidth: 300,
    speedPxPerSec: 200,
    deltaSec: 0.05,
  });
  assert.equal(next, 490);

  const wrapped = advanceMarqueeOffset({
    currentX: -299,
    trackWidth: 800,
    textWidth: 300,
    speedPxPerSec: 200,
    deltaSec: 0.05, // -309 -> overshoot 9 past -300 -> 800 - 9 = 791
  });
  assert.equal(wrapped, 791);
});

test('computeMarqueeFontSizePx scales proportionally without vertical clipping', () => {
  const small = computeMarqueeFontSizePx(390, 20, 20);
  const large = computeMarqueeFontSizePx(390, 20, 100);
  assert.ok(large > small);
  assert.ok(large <= 370);
});

test('computeSpeedPxPerSec increases monotonically from MIN_SPEED to MAX_SPEED', () => {
  const sMin = computeSpeedPxPerSec(MIN_SPEED, 800);
  const s50 = computeSpeedPxPerSec(50, 800);
  const s100 = computeSpeedPxPerSec(100, 800);
  const sMax = computeSpeedPxPerSec(MAX_SPEED, 800);
  assert.ok(sMin < s50 && s50 < s100 && s100 < sMax);
  assert.equal(computeSpeedPxPerSec(MAX_SPEED + 100, 800), sMax);
});

test('isLightHexColor distinguishes dark and light backgrounds', () => {
  assert.equal(isLightHexColor('#000000'), false);
  assert.equal(isLightHexColor('#7F1D1D'), false);
  assert.equal(isLightHexColor('#FAFAFA'), true);
  assert.equal(isLightHexColor('#FDE047'), true);
});

test('loadPresets returns empty array on empty storage without seeding defaults', () => {
  const storage = new MemoryStorage();
  const initial = loadPresets(storage);
  assert.equal(initial.length, 0);
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test('loadPresets strips untouched legacy defaults once while preserving custom presets', () => {
  const storage = new MemoryStorage();
  const legacyAndCustom = [
    {
      id: 'starter-1',
      text: 'ВСТРЕЧАЕМ У ВЫХОДА А · ТАКСИ УЖЕ ЖДЁТ',
      backgroundColor: '#000000',
      textColor: '#FDE047',
      fontFamily: 'Russo One',
      fontSize: 78,
      speed: 52,
    },
    {
      ...createEmptyPresetDraft(),
      id: 'custom-1',
      text: 'МОЙ ПРЕСЕТ',
    },
  ];
  savePresets(legacyAndCustom, storage);
  const loaded = loadPresets(storage);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, 'custom-1');
});

test('upsertPreset and deletePresetById update list immutably', () => {
  const draft = { ...createEmptyPresetDraft(), id: 'custom-1', text: 'ПРИВЕТ' };
  const added = upsertPreset([], draft);
  assert.equal(added.length, 1);
  assert.equal(added[0].id, 'custom-1');

  const edited = upsertPreset(added, { ...draft, text: 'ОБНОВЛЕНО' });
  assert.equal(edited.length, 1);
  assert.equal(edited[0].text, 'ОБНОВЛЕНО');

  const removed = deletePresetById(edited, 'custom-1');
  assert.equal(removed.length, 0);
});

test('savePresets and loadPresets preserve speed up to MAX_SPEED', () => {
  const storage = new MemoryStorage();
  const fastPreset = {
    ...createEmptyPresetDraft(),
    id: 'fast-1',
    text: 'БЫСТРО',
    speed: MAX_SPEED,
  };
  savePresets([fastPreset], storage);
  const loaded = loadPresets(storage);
  assert.equal(loaded[0].speed, MAX_SPEED);
});
