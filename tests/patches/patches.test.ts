import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setupGlobalImports } from '../utils/mockImports';

vi.mock('../../src/patches/settingsHijack', () => ({
  hijackJquery: vi.fn(),
  poolDOMExtensions: vi.fn(),
}));
vi.mock('../../src/patches/overrides', () => ({
  overrideSpinner: vi.fn(),
  angleSendButton: vi.fn(),
  combineChatMenu: vi.fn(),
  patchTopbarToggle: vi.fn(),
}));
vi.mock('../../src/patches/unpatch', () => ({
  unangleSendButton: vi.fn(),
  unpatchCombinedChatMenu: vi.fn(),
  unpatchSpinner: vi.fn(),
  unpatchTopbarToggle: vi.fn(),
}));
vi.mock('../../src/utils/gfx', () => ({
  applyLowGfxMode: vi.fn(),
  removeLowGfxMode: vi.fn(),
}));
vi.mock('../../src/st/selfCheck', () => ({
  runCompatSelfCheck: vi.fn(),
}));
vi.mock('../../src/patches/touchContextMenu', () => ({
  applyTouchContextMenu: vi.fn(),
  removeTouchContextMenu: vi.fn(),
}));
vi.mock('../../src/patches/streamOptimizer', () => ({
  applyStreamOptimizer: vi.fn(),
  removeStreamOptimizer: vi.fn(),
}));

describe('patches dependency waiting', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    setupGlobalImports();
    document.body.innerHTML = '';
  });

  afterEach(async () => {
    const { unpatchAll } = await import('../../src/patches');
    await unpatchAll();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('waits until dependsOnElementQuerySelector exists before running patch', async () => {
    const { addPatch, performPatches, removePatch } = await import(
      '../../src/patches'
    );
    await performPatches();

    const run = vi.fn();
    const antipatch = vi.fn();
    addPatch({
      name: 'test-delayed-patch',
      dependsOnElementQuerySelector: '#delayed-anchor',
      run,
      antipatch,
    });

    expect(run).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2000);
    expect(run).not.toHaveBeenCalled();

    const anchor = document.createElement('div');
    anchor.id = 'delayed-anchor';
    document.body.appendChild(anchor);

    await vi.advanceTimersByTimeAsync(1000);
    expect(run).toHaveBeenCalledTimes(1);

    removePatch('test-delayed-patch');
    expect(antipatch).toHaveBeenCalledTimes(1);
  });

  it('cancels polling cleanly if reverted before dependency appears', async () => {
    const { addPatch, performPatches, removePatch } = await import(
      '../../src/patches'
    );
    await performPatches();

    const run = vi.fn();
    addPatch({
      name: 'test-cancelled-patch',
      dependsOnElementQuerySelector: '#never-shows-before-cancel',
      run,
    });

    removePatch('test-cancelled-patch');

    const anchor = document.createElement('div');
    anchor.id = 'never-shows-before-cancel';
    document.body.appendChild(anchor);

    await vi.advanceTimersByTimeAsync(2000);
    expect(run).not.toHaveBeenCalled();
  });
});
