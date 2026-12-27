import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSTEvents } from '../../../../hooks/useSTEvents';

import {
  changeMainAPI,
  saveSettingsDebounced,
  eventSource,
  event_types,
} from '../../../../st/script';

export interface ConnectionProfile {
  id: string;
  mode: string;
  name?: string;
  api?: string;
  preset?: string;
  model?: string;
  proxy?: string;
  instruct?: string;
  context?: string;
  'instruct-state'?: string;
  tokenizer?: string;
  'stop-strings'?: string;
  'start-reply-with'?: string;
  'reasoning-template'?: string;
  'prompt-post-processing'?: string;
  sysprompt?: string;
  'sysprompt-state'?: string;
  'api-url'?: string;
  'secret-id'?: string;
  'regex-preset'?: string;
  exclude?: string[];
}

export type MainAPIValues =
  'kobold' | 'openai' | 'novel' | 'textgenerationwebui' | 'koboldhorde';

interface ConnectionManagerSettings {
  profiles: ConnectionProfile[];
  selectedProfile: string;
}

const getConnectionManagerSettings = (): ConnectionManagerSettings | null => {
  const settings = SillyTavern.getContext().extensionSettings
    ?.connectionManager as ConnectionManagerSettings | undefined;
  return settings ?? null;
};

const ensureConnectionManagerSettings = (): ConnectionManagerSettings => {
  const extSettings = SillyTavern.getContext().extensionSettings;
  if (!extSettings.connectionManager) {
    extSettings.connectionManager = {
      profiles: [],
      selectedProfile: '',
    };
  }
  return extSettings.connectionManager as ConnectionManagerSettings;
};

const createDebouncedEmitter = () => {
  const lodash = SillyTavern?.libs?.lodash;
  if (typeof lodash?.debounce === 'function') {
    return lodash.debounce((profile: ConnectionProfile) => {
      eventSource.emit(event_types.CONNECTION_PROFILE_UPDATED, profile);
    }, 300);
  }

  let timer: number | null = null;
  const debounced = (profile: ConnectionProfile) => {
    if (timer !== null) clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = null;
      eventSource.emit(event_types.CONNECTION_PROFILE_UPDATED, profile);
    }, 300);
  };
  debounced.cancel = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
  return debounced;
};

export const useConnectionManager = () => {
  const [profilesState, setProfilesState] = useState<ConnectionProfile[]>(
    () => getConnectionManagerSettings()?.profiles || [],
  );
  const [selectedProfileIdState, setSelectedProfileIdState] = useState<string>(
    () => getConnectionManagerSettings()?.selectedProfile || '',
  );

  const syncFromSettings = useCallback(() => {
    const cm = getConnectionManagerSettings();
    setProfilesState([...(cm?.profiles || [])]);
    setSelectedProfileIdState(cm?.selectedProfile || '');
  }, []);

  useSTEvents(
    useMemo(
      () => ({
        [event_types.CONNECTION_PROFILE_CREATED]: syncFromSettings,
        [event_types.CONNECTION_PROFILE_UPDATED]: syncFromSettings,
        [event_types.CONNECTION_PROFILE_DELETED]: syncFromSettings,
        [event_types.CONNECTION_PROFILE_LOADED]: syncFromSettings,
      }),
      [syncFromSettings],
    ),
  );

  const emitProfileUpdated = useMemo(() => createDebouncedEmitter(), []);

  useEffect(() => {
    return () => {
      emitProfileUpdated.cancel?.();
    };
  }, [emitProfileUpdated]);

  const getSelectedProfile = (): ConnectionProfile | undefined => {
    return profilesState.find(
      (profile) => profile.id === selectedProfileIdState,
    );
  };

  const getCurrentApi = useCallback((): MainAPIValues => {
    return SillyTavern.getContext().mainApi as MainAPIValues;
  }, []);

  const setProfiles = useCallback((newProfiles: ConnectionProfile[]) => {
    setProfilesState(newProfiles);
    ensureConnectionManagerSettings().profiles = newProfiles;
  }, []);

  const setSelectedProfile = useCallback((profileId: string) => {
    setSelectedProfileIdState(profileId);
    const nativeSelect = document.getElementById(
      'connection_profiles',
    ) as HTMLSelectElement | null;
    if (nativeSelect) {
      nativeSelect.value = profileId;
      nativeSelect.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    ensureConnectionManagerSettings().selectedProfile = profileId;
    eventSource.emit(event_types.CONNECTION_PROFILE_LOADED, profileId);
  }, []);

  const setCurrentApi = useCallback((api: MainAPIValues) => {
    // Fallback in case the change hasnt hit main yet
    try {
      if (changeMainAPI.length === 1) {
        // @ts-expect-error shut up
        changeMainAPI(api);
      } else {
        throw new Error(
          'changeMainAPI has unexpected signature, attempting fallback',
        );
      }
    } catch {
      console.warn(
        'Failed to change main API via function, falling back to DOM',
      );
      // Whoever made the api setting DOM dependent
      // can be lucky I'm not a violent person.
      $('#main_api').val(api).trigger('change');
    }
    saveSettingsDebounced();
  }, []);

  const updateCurrentProfile = (...updates: Partial<ConnectionProfile>[]) => {
    const selectedProfile = getSelectedProfile();
    if (!selectedProfile) return;

    const updatedProfile = Object.assign({}, selectedProfile, ...updates);
    const updatedProfiles = profilesState.map((p) =>
      p.id === selectedProfile.id ? updatedProfile : p,
    );
    setProfiles(updatedProfiles);
    saveSettingsDebounced();
    emitProfileUpdated(updatedProfile);
  };

  const deleteProfile = useCallback(
    (profileId: string) => {
      const remaining = profilesState.filter((p) => p.id !== profileId);
      setProfiles(remaining);
      if (selectedProfileIdState === profileId) {
        setSelectedProfileIdState('');
        ensureConnectionManagerSettings().selectedProfile = '';
      }
      saveSettingsDebounced();
      eventSource.emit(event_types.CONNECTION_PROFILE_DELETED, profileId);
    },
    [profilesState, selectedProfileIdState, setProfiles],
  );

  const importProfiles = useCallback(
    (incoming: ConnectionProfile[]): number => {
      const existingIds = new Set(profilesState.map((p) => p.id));
      const existingNames = new Set(profilesState.map((p) => p.name));
      const added: ConnectionProfile[] = [];

      for (const raw of incoming) {
        if (!raw || typeof raw !== 'object' || typeof raw.mode !== 'string') {
          continue;
        }
        let id =
          typeof raw.id === 'string' && raw.id.trim()
            ? raw.id
            : crypto.randomUUID();
        if (existingIds.has(id)) {
          id = crypto.randomUUID();
        }
        existingIds.add(id);

        const baseName =
          typeof raw.name === 'string' && raw.name.trim()
            ? raw.name.trim()
            : 'Imported Profile';
        let name = baseName;
        let suffix = 1;
        while (existingNames.has(name)) {
          name = `${baseName} (${suffix++})`;
        }
        existingNames.add(name);

        added.push({ ...raw, id, name });
      }

      if (added.length === 0) return 0;

      const updated = [...profilesState, ...added];
      setProfiles(updated);
      saveSettingsDebounced();
      for (const profile of added) {
        eventSource.emit(event_types.CONNECTION_PROFILE_CREATED, profile);
      }
      return added.length;
    },
    [profilesState, setProfiles],
  );

  return {
    profiles: profilesState,
    selectedProfileId: selectedProfileIdState,
    selectedProfile: getSelectedProfile(),
    updateCurrentProfile,
    getCurrentApi,
    setProfiles,
    setCurrentApi,
    setSelectedProfile,
    deleteProfile,
    importProfiles,
    syncFromSettings,
  };
};
