import { hijackJquery, poolDOMExtensions } from './patches/settingsHijack';
import {
  overrideSpinner,
  angleSendButton,
  combineChatMenu,
  patchTopbarToggle,
} from './patches/overrides';
import {
  unangleSendButton,
  unpatchCombinedChatMenu,
  unpatchSpinner,
  unpatchTopbarToggle,
} from './patches/unpatch';
import { applyLowGfxMode, removeLowGfxMode } from './utils/gfx';
import { runCompatSelfCheck } from './st/selfCheck';
import {
  applyTouchContextMenu,
  removeTouchContextMenu,
} from './patches/touchContextMenu';
import {
  applyStreamOptimizer,
  removeStreamOptimizer,
} from './patches/streamOptimizer';

const RESOLVE_FAILURES_MAX = 60;

export type Patch = {
  name: string;
  run: () => void;
  antipatch?: () => void;
  dependsOnElementQuerySelector?: string | undefined;
};

export const patches: Patch[] = [
  {
    name: 'ui-hideTopBar',
    run: () => $('#top-bar').hide(),
    antipatch: () => $('#top-bar').show(),
  },
  {
    name: 'ui-hideTopSettingsHolder',
    run: () => $('#top-settings-holder').hide(),
    antipatch: () => $('#top-settings-holder').show(),
  },
  { name: 'hijackJquery', run: hijackJquery },
  { name: 'st-compatSelfCheck', run: runCompatSelfCheck },
  {
    name: 'ui-touchContextMenu',
    run: applyTouchContextMenu,
    antipatch: removeTouchContextMenu,
  },
  {
    name: 'perf-streamMorph',
    run: applyStreamOptimizer,
    antipatch: removeStreamOptimizer,
  },
  {
    name: 'ui-lowGfxMode',
    run: applyLowGfxMode,
    antipatch: removeLowGfxMode,
  },
  {
    name: 'ui-overrideSpinner',
    run: overrideSpinner,
    antipatch: unpatchSpinner,
  },
  {
    name: 'ui-angleSendButton',
    run: angleSendButton,
    antipatch: unangleSendButton,
  },
  {
    name: 'ui-combineChatMenu',
    run: combineChatMenu,
    antipatch: unpatchCombinedChatMenu,
  },
  { name: 'poolDOMExtensions', run: poolDOMExtensions },
  {
    name: 'ui-patchToggleSidebarTopbar',
    run: patchTopbarToggle,
    antipatch: unpatchTopbarToggle,
    dependsOnElementQuerySelector: '#extensionTopBarToggleSidebar',
  },
];

const appliedPatches = new Set<string>();
const pendingPatchCancels = new Map<string, () => void>();
let patchingActive = false;

const runPatchNow = (patch: Patch) => {
  if (appliedPatches.has(patch.name)) return;
  try {
    dislog.custom('PATCHER', `Applying Patch: ${patch.name}`);
    patch.run();
    appliedPatches.add(patch.name);
  } catch (error) {
    dislog.error(`Failed to Apply Patch: ${patch.name}`, error);
  }
};

export const applyPatch = (patch: Patch) => {
  if (appliedPatches.has(patch.name) || pendingPatchCancels.has(patch.name)) {
    return;
  }

  const selector = patch.dependsOnElementQuerySelector;
  if (selector && !document.querySelector(selector)) {
    let failures = 0;
    const interval = window.setInterval(() => {
      if (!patchingActive) {
        clearInterval(interval);
        pendingPatchCancels.delete(patch.name);
        return;
      }

      if (document.querySelector(selector)) {
        clearInterval(interval);
        pendingPatchCancels.delete(patch.name);
        runPatchNow(patch);
        return;
      }

      failures++;
      if (failures >= RESOLVE_FAILURES_MAX) {
        clearInterval(interval);
        pendingPatchCancels.delete(patch.name);
        dislog.debug(
          `Skipped patch "${patch.name}": dependency "${selector}" did not appear.`,
        );
      }
    }, 1000);

    pendingPatchCancels.set(patch.name, () => {
      clearInterval(interval);
      pendingPatchCancels.delete(patch.name);
    });
    return;
  }

  runPatchNow(patch);
};

export const revertPatch = (patch: Patch) => {
  pendingPatchCancels.get(patch.name)?.();

  if (!appliedPatches.has(patch.name)) {
    return;
  }

  if (!patch.antipatch) {
    appliedPatches.delete(patch.name);
    return;
  }

  try {
    dislog.custom('PATCHER', `Reverting Patch: ${patch.name}`);
    patch.antipatch();
  } catch (error) {
    dislog.error(`Failed to Revert Patch: ${patch.name}`, error);
  } finally {
    appliedPatches.delete(patch.name);
  }
};

export const addPatch = (patch: Patch) => {
  if (patches.some((existing) => existing.name === patch.name)) {
    dislog.warn(
      `Patch with name "${patch.name}" already exists. Ignoring duplicate registration.`,
    );
    return;
  }

  patches.push(patch);

  if (patchingActive) {
    applyPatch(patch);
  }
};

export const removePatch = (name: string) => {
  const index = patches.findIndex((patch) => patch.name === name);
  if (index !== -1) {
    const [patch] = patches.splice(index, 1);
    if (patch) {
      revertPatch(patch);
    }
  }
};

export const getPatches = () => patches;

export const getPatchByName = (name: string) =>
  patches.find((patch) => patch.name === name);

export const performPatches = async () => {
  patchingActive = true;

  for (const patch of patches) {
    try {
      applyPatch(patch);
    } catch {
      dislog.error(`Failed to apply patch ${patch.name}`);
    }
  }
};

export const unpatchAll = async () => {
  patchingActive = false;

  for (const patch of patches) {
    revertPatch(patch);
  }
};
