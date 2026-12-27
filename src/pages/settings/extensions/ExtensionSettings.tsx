import {
  useCallback,
  useEffect,
  lazy,
  useMemo,
  useRef,
  Suspense,
  memo,
  useState,
} from 'react';

import type { Manifest } from '../../../services/extensionService';
import { useExtensionState } from '../../../providers/contentProviders/extensionProvider';
import { usePopup } from '../../../providers/popupProvider';
import ExtensionSection from './components/ExtensionSection';
import PendingChangesBanner from './components/PendingChanges';
import IconButton from '../../../components/common/IconButton/IconButton';
import Search from '../../../components/common/search/search';
import InstallPopup from './components/popups/InstallPopup';
import { useBackHandlerBypass } from '../../../hooks/useBackHandler';

import { saveSettingsDebounced } from '../../../st/script';
import { deleteExtension } from '../../../st/extensions';
const SettingsFrame = lazy(() => import('../base/Base'));

export type Version = {
  isUpToDate: boolean;
  currentBranchName: string;
  currentCommitHash: string;
  remoteUrl: string;
};

export interface ExtensionInfo {
  name: string;
  type: string;
  disabled: boolean;
  manifest?: Manifest | undefined;
  settings?: JQuery<HTMLElement> | null | undefined;
  version?: Version | undefined;
}

export interface ExtensionList {
  local: ExtensionInfo[];
  global: ExtensionInfo[];
  system: ExtensionInfo[];
}

const ExtensionSettings = () => {
  const {
    extensions,
    toggleExtension,
    categorizedExtensions,
    disabledExtensions,
    updatedExtensions,
    refreshExtensions,
    fetchVersions,
  } = useExtensionState();

  const hasRequestedVersionsRef = useRef(false);

  useEffect(() => {
    if (!hasRequestedVersionsRef.current && extensions.length > 0) {
      hasRequestedVersionsRef.current = true;
      const run = () => {
        void fetchVersions(extensions);
      };
      if (typeof requestIdleCallback === 'function') {
        const id = requestIdleCallback(run, { timeout: 1000 });
        return () => cancelIdleCallback(id);
      }
      const id = window.setTimeout(run, 0);
      return () => clearTimeout(id);
    }
  }, [extensions, fetchVersions]);
  const { bypassAndReload } = useBackHandlerBypass();
  const { openPopup } = usePopup();

  const initialDisabledStateRef = useRef<Set<string>>(
    new Set(disabledExtensions),
  );
  const [shouldForceBanner, setShouldForceBanner] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const onToggle = useCallback(
    (extension: ExtensionInfo) => {
      toggleExtension(extension);
    },
    [toggleExtension],
  );

  const handleClose = useCallback(() => {
    saveSettingsDebounced();
  }, []);

  const handleDelete = useCallback(
    (extension: ExtensionInfo) => {
      const extensionName = extension.name.replace('third-party/', '');
      openPopup(null, {
        title: 'Confirm Deletion',
        confirmText: 'Delete',
        confirmVariant: 'danger',
        cancelText: 'Cancel',
        description: `Delete extension "${extensionName}"? This action cannot be undone.`,
        onConfirm: async () => {
          setShouldForceBanner(true);
          await deleteExtension(extensionName);
          refreshExtensions();
        },
        onCancel: () => void 0,
      });
    },
    [openPopup, refreshExtensions],
  );

  const sections = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filterList = (list: ExtensionInfo[]) => {
      if (!query) return list;
      return list.filter((ext) => {
        const haystack = [
          ext.manifest?.display_name || '',
          ext.name,
          ext.manifest?.author || '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      });
    };

    return [
      {
        title: 'System Extensions',
        extensions: filterList(categorizedExtensions.system),
      },
      {
        title: 'Global Extensions',
        extensions: filterList(categorizedExtensions.global),
      },
      {
        title: 'Local Extensions',
        extensions: filterList(categorizedExtensions.local),
      },
    ];
  }, [categorizedExtensions, searchQuery]);

  const hasAnyMatches = useMemo(
    () => sections.some((section) => section.extensions.length > 0),
    [sections],
  );

  const hasPendingChanges = useMemo(() => {
    if (shouldForceBanner) return true;
    // eslint-disable-next-line react-hooks/refs
    if (disabledExtensions.length !== initialDisabledStateRef.current.size)
      return true;

    for (const ext of disabledExtensions) {
      // eslint-disable-next-line react-hooks/refs
      if (!initialDisabledStateRef.current.has(ext)) return true;
    }

    if (updatedExtensions && updatedExtensions.length > 0) return true;

    return false;
  }, [disabledExtensions, shouldForceBanner, updatedExtensions]);

  const reloadWindow = useCallback(() => {
    bypassAndReload();
  }, [bypassAndReload]);

  const openInstallPopup = useCallback(
    () =>
      openPopup(
        <InstallPopup
          onInstall={() => {
            setShouldForceBanner(true);
            refreshExtensions();
          }}
        />,
        {
          title: 'Install New Extension',
        },
      ),
    [openPopup, refreshExtensions],
  );

  return (
    <>
      <Suspense>
        <SettingsFrame
          title="Extension Settings"
          onClose={handleClose}
          header={
            hasPendingChanges ? (
              <PendingChangesBanner onReload={reloadWindow} />
            ) : null
          }
        >
          <div className="settings-section space-y-6">
            <Search onInput={setSearchQuery} placeholder="Search extensions" />
            <div>
              {!hasAnyMatches && searchQuery.trim() ? (
                <div className="text-gray-400 text-center py-8">
                  No extensions found.
                </div>
              ) : (
                sections.map(
                  ({ title, extensions }) =>
                    extensions.length > 0 && (
                      <ExtensionSection
                        key={title}
                        title={title}
                        extensions={extensions}
                        onToggle={onToggle}
                        onDelete={handleDelete}
                      />
                    ),
                )
              )}
            </div>
            <div
              className="absolute bottom-4 right-4 text-sm text-muted bg-blurple rounded-full p-2 cursor-pointer hover:bg-blurple/80 transition"
              onClick={openInstallPopup}
            >
              <IconButton
                faIcon="fa-solid fa-plus"
                rounded
                tooltip="Add Extension"
              />
            </div>
          </div>
        </SettingsFrame>
      </Suspense>
    </>
  );
};

export default memo(ExtensionSettings);
