import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import setupGlobalImports from '../utils/mockImports';

const mockCommonProviders = () => {
  vi.doMock('../../src/app/App', () => ({
    default: () => <div data-testid="app" />,
  }));
  vi.doMock('../../src/app/Compose', () => ({
    default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  }));
  vi.doMock('../../src/bridges/MessageContextMenu', () => ({
    default: () => <div data-testid="menu" />,
  }));
  vi.doMock('../../src/components/plusMenu/PlusMenu', () => ({
    default: () => null,
  }));
  vi.doMock('../../src/components/common/ErrorBoundary/ErrorBoundary', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/platformProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/backHandlerProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/contentProviders/extensionProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/contentProviders/personaProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/popupProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/pageProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/modalProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/bottomSheetProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/contextMenuProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock('../../src/providers/searchProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
  }));
  vi.doMock(
    '../../src/providers/contentProviders/sidebarStateProvider',
    () => ({
      SidebarProvider: ({ children }: { children: React.ReactNode }) =>
        children,
    }),
  );
  vi.doMock('../../src/providers/discordiaSettingsProvider', () => ({
    SettingsProvider: ({ children }: { children: React.ReactNode }) => children,
  }));
};

describe('index lifecycle hooks', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    setupGlobalImports();
    document.body.innerHTML = '';
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        get length() {
          return store.size;
        },
        key: (index: number) => Array.from(store.keys())[index] ?? null,
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
        clear: () => {
          store.clear();
        },
      },
    });
    window.discordia = {
      backups: {},
      extensionTemplates: [],
      imports: vi.fn(),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('activates cleanly via onActivate and is idempotent on repeat calls', async () => {
    const host = document.createElement('div');
    host.id = 'host';
    const topBar = document.createElement('div');
    topBar.id = 'top-bar';
    host.appendChild(topBar);
    document.body.appendChild(host);

    const performPatches = vi.fn();
    const render = vi.fn();
    const createRoot = vi.fn(() => ({ render, unmount: vi.fn() }));
    const registerExtensionAPI = vi.fn();
    const markDiscordiaReady = vi.fn();

    vi.doMock('../../src/patches', () => ({
      performPatches,
      unpatchAll: vi.fn(),
    }));
    vi.doMock('../../src/utils/discordiaUtils', () => ({
      disableDiscordia: vi.fn(),
    }));
    vi.doMock('react-dom/client', () => ({ createRoot }));
    vi.doMock('../../src/apis/extensionAPI', () => ({
      registerExtensionAPI,
      markDiscordiaReady,
    }));
    mockCommonProviders();

    const entry = await import('../../src/index');

    // Importing alone must not mount or patch until onActivate is called.
    expect(performPatches).not.toHaveBeenCalled();
    expect(document.getElementById('discordia-root')).toBeNull();

    entry.onActivate();
    entry.onActivate(); // second call should be a no-op

    const rootContainer = document.getElementById('discordia-root');
    expect(rootContainer).toBeTruthy();
    expect(host.firstElementChild?.id).toBe('discordia-root');
    expect(performPatches).toHaveBeenCalledTimes(1);
    expect(createRoot).toHaveBeenCalledTimes(1);
    expect(createRoot).toHaveBeenCalledWith(rootContainer);
    expect(render).toHaveBeenCalledTimes(1);
    expect(registerExtensionAPI).toHaveBeenCalledTimes(1);
    expect(markDiscordiaReady).toHaveBeenCalledTimes(1);
  });

  it('does not apply patches again when remounting an existing root', async () => {
    const host = document.createElement('div');
    host.id = 'host';

    const existingRoot = document.createElement('div');
    existingRoot.id = 'discordia-root';
    host.appendChild(existingRoot);

    const topBar = document.createElement('div');
    topBar.id = 'top-bar';
    host.appendChild(topBar);
    document.body.appendChild(host);

    const performPatches = vi.fn();
    const createRoot = vi.fn(() => ({ render: vi.fn(), unmount: vi.fn() }));

    vi.doMock('../../src/patches', () => ({
      performPatches,
      unpatchAll: vi.fn(),
    }));
    vi.doMock('../../src/utils/discordiaUtils', () => ({
      disableDiscordia: vi.fn(),
    }));
    vi.doMock('react-dom/client', () => ({ createRoot }));
    vi.doMock('../../src/apis/extensionAPI', () => ({
      registerExtensionAPI: vi.fn(),
      markDiscordiaReady: vi.fn(),
    }));
    mockCommonProviders();

    const entry = await import('../../src/index');
    entry.onActivate();

    expect(performPatches).not.toHaveBeenCalled();
    expect(createRoot).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll('#discordia-root').length).toBe(1);
  });

  it('calls disableDiscordia(false) on onDisable and removes stored data on onClean', async () => {
    const disableDiscordia = vi.fn().mockResolvedValue(undefined);
    vi.doMock('../../src/patches', () => ({
      performPatches: vi.fn(),
      unpatchAll: vi.fn(),
    }));
    vi.doMock('../../src/utils/discordiaUtils', () => ({
      disableDiscordia,
    }));
    vi.doMock('../../src/apis/extensionAPI', () => ({
      registerExtensionAPI: vi.fn(),
      markDiscordiaReady: vi.fn(),
    }));
    mockCommonProviders();

    const saveSettingsDebounced = vi.fn();
    const extensionSettings: Record<string, unknown> = {
      discordia: { behavior: { legacyEditing: true } },
      otherExt: { keep: true },
    };
    (globalThis as unknown as { SillyTavern: unknown }).SillyTavern = {
      getContext: () => ({
        extensionSettings,
        saveSettingsDebounced,
      }),
    };

    window.localStorage.setItem('discordia.extension.demo.key', '123');
    window.localStorage.setItem('unrelated.key', 'keep');

    const entry = await import('../../src/index');
    await entry.onDisable();
    expect(disableDiscordia).toHaveBeenCalledWith(false);

    entry.onClean();
    expect('discordia' in extensionSettings).toBe(false);
    expect(extensionSettings.otherExt).toEqual({ keep: true });
    expect(saveSettingsDebounced).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem('discordia.extension.demo.key')).toBeNull();
    expect(window.localStorage.getItem('unrelated.key')).toBe('keep');
  });
});
