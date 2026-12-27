import { useCallback, useEffect, useMemo, useState } from 'react';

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

  return {
    profiles: profilesState,
    selectedProfileId: selectedProfileIdState,
    selectedProfile: getSelectedProfile(),
    updateCurrentProfile,
    getCurrentApi,
    setProfiles,
    setCurrentApi,
    setSelectedProfile,
  };
};
