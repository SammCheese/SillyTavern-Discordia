import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { performPatches, unpatchAll } from './patches';

import './styles.css';
import 'react-loading-skeleton/dist/skeleton.css';

import PageProvider from './providers/pageProvider';
import ModalProvider from './providers/modalProvider';
import BottomSheetProvider from './providers/bottomSheetProvider';
import PopupProvider from './providers/popupProvider';
import MessageContextMenu from './bridges/MessageContextMenu';
import PlusMenu from './components/plusMenu/PlusMenu';
import ContextMenuProvider from './providers/contextMenuProvider';
import BackHandlerProvider from './providers/backHandlerProvider';
import SearchProvider from './providers/searchProvider';
import ExtensionProvider from './providers/contentProviders/extensionProvider';
import PlatformProvider from './providers/platformProvider';
import PersonaProvider from './providers/contentProviders/personaProvider';

import Compose from './app/Compose';
import ErrorBoundary from './components/common/ErrorBoundary/ErrorBoundary';

import App from './app/App';
import { SidebarProvider } from './providers/contentProviders/sidebarStateProvider';
import { SettingsProvider } from './providers/discordiaSettingsProvider';
import { markDiscordiaReady, registerExtensionAPI } from './apis/extensionAPI';
import { disableDiscordia } from './utils/discordiaUtils';

const EXTENSION_STORAGE_PREFIX = 'discordia.extension.';

let isActivated = false;

export let rootContainer = document.getElementById(
  'discordia-root',
) as HTMLDivElement;

const prepareRootContainer = (): boolean => {
  const existing = document.getElementById('discordia-root');
  let isRemounting = false;

  if (existing) {
    window.discordia?.__root?.unmount();
    existing.remove();
    isRemounting = true;
  }

  rootContainer = document.createElement('div');
  rootContainer.id = 'discordia-root';
  return isRemounting;
};

const startApp = (safeStart: boolean = false) => {
  let root: Root | null = null;

  try {
    window.discordia = window.discordia || {
      extensionTemplates: [],
      backups: {},
    };

    registerExtensionAPI();
    const isRemounting = prepareRootContainer();

    // Insert sidebar before top bar
    const topBar = document.getElementById('top-bar');

    if (topBar) {
      topBar.parentNode?.insertBefore(rootContainer, topBar);
    } else {
      // Fallback to body if top bar is not found
      document.body.appendChild(rootContainer);
    }

    if (!safeStart && !isRemounting) {
      performPatches();
    }

    // Compose all providers
    const providers = [
      // Necessary Evil
      ErrorBoundary,
      // Functionality Provider
      PlatformProvider,
      BackHandlerProvider,
      // Settings Provider
      SettingsProvider,
      // Data Providers
      SidebarProvider,
      ExtensionProvider,
      PersonaProvider,
      // UI Providers
      ErrorBoundary,
      PopupProvider,
      PageProvider,
      ModalProvider,
      BottomSheetProvider,
      ContextMenuProvider,
      SearchProvider,
    ];

    // Create React root
    root = createRoot(rootContainer);
    root.render(
      <StrictMode>
        <Compose components={providers}>
          <MessageContextMenu />
          <PlusMenu />
          <App />
        </Compose>
      </StrictMode>,
    );

    window.discordia.__root = root;
    isActivated = true;

    markDiscordiaReady();
  } catch (error) {
    console.error('Error starting Discordia:', error);

    if (root) {
      root.unmount();
    }

    if (!safeStart) {
      toastr.warning(
        'Failed to start Discordia. Retrying in safe mode.',
        'Discordia',
        {
          timeOut: 5000,
        },
      );
      unpatchAll();
      startApp(true);
    } else {
      toastr.error(
        'Failed to start Discordia. Check the console for details.',
        'Discordia',
        {
          timeOut: 5000,
        },
      );
    }
  }
};

export function onActivate() {
  if (isActivated && document.getElementById('discordia-root')) {
    return;
  }
  startApp();
}

export async function onDisable() {
  isActivated = false;
  await disableDiscordia(false);
}

export function onClean() {
  const context = SillyTavern.getContext();
  if (context?.extensionSettings && 'discordia' in context.extensionSettings) {
    delete context.extensionSettings.discordia;
    context.saveSettingsDebounced?.();
  }

  try {
    const storage = window.localStorage;
    if (!storage) return;
    const keysToRemove: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(EXTENSION_STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => storage.removeItem(key));
  } catch (error) {
    dislog.warn('Failed to clear Discordia extension localStorage:', error);
  }
}

export default startApp;
