import { memo, useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { ApiBucket } from '../../ConnectionSettings';
import Select from '../../../../../components/common/Select/Select';
import Input from '../../../../../components/common/Input/Input';
import Checkbox from '../../../../../components/common/Checkbox/Checkbox';
import Button from '../../../../../components/common/Button/Button';
import Divider from '../../../../../components/common/Divider/Divider';
import { useConnectionManager } from '../../hooks/connectionManager';
import { getTextGenStatus } from '../../services/textgenConn';

import {
  saveSettingsDebounced,
  setOnlineStatus,
} from '../../../../../st/script';
import { getSecretLabelById } from '../../../../../st/secrets';
import { textGenSettingsModule as genSet } from '../../../../../st/textGenSettings';

interface TextGenerationSettingsProps {
  entries: ApiBucket[];
}

const TextGenerationSettings = ({ entries }: TextGenerationSettingsProps) => {
  const { selectedProfile, updateCurrentProfile } = useConnectionManager();
  const [textSettings, setTextSettings] = useState(
    () => genSet.textgenerationwebui_settings,
  );
  const [connectionStatus, setConnectionStatus] = useState<
    string | false | undefined
  >(undefined);

  const initialApiUrl =
    selectedProfile?.['api-url'] ??
    textSettings.server_urls?.[selectedProfile?.api || textSettings.type] ??
    '';
  const [apiUrl, setApiUrl] = useState<string>(initialApiUrl);

  const options = useMemo(
    () =>
      entries.map((entry) => ({
        value: entry.name,
        label: entry.name,
      })),
    [entries],
  );

  const updateGlobalSetting = useCallback(
    (key: keyof typeof textSettings, value: unknown) => {
      setTextSettings((prev: typeof textSettings) => ({
        ...prev,
        [key]: value,
      }));
      SillyTavern.getContext().textCompletionSettings[key] = value as never;
      saveSettingsDebounced();
    },
    [],
  );

  const [autoConnectState, setAutoConnectState] = useState(
    () => SillyTavern.getContext().extensionSettings.autoConnect,
  );
  const [deriveContextState, setDeriveContextState] = useState(
    () => SillyTavern.getContext().powerUserSettings.context_size_derived,
  );
  const [apiKeyInput, setApiKeyInput] = useState('');

  const urlTimerRef = useRef<number | null>(null);

  const persistApiUrl = useCallback(
    (value: string, apiType: string) => {
      if (urlTimerRef.current !== null) clearTimeout(urlTimerRef.current);
      urlTimerRef.current = window.setTimeout(() => {
        urlTimerRef.current = null;
        const currentUrls =
          SillyTavern.getContext().textCompletionSettings.server_urls || {};
        updateGlobalSetting('server_urls', {
          ...currentUrls,
          [apiType]: value,
        });
        updateCurrentProfile({ 'api-url': value });
      }, 300);
    },
    [updateCurrentProfile, updateGlobalSetting],
  );

  useEffect(() => {
    return () => {
      if (urlTimerRef.current !== null) {
        clearTimeout(urlTimerRef.current);
        urlTimerRef.current = null;
      }
    };
  }, []);

  // Handlers
  const handleTypeChange = useCallback(
    (value: string | number) => {
      const nextType = String(value);
      updateCurrentProfile({ api: nextType });
      updateGlobalSetting('type', nextType);
      const savedUrl = textSettings.server_urls?.[nextType];
      if (typeof savedUrl === 'string') {
        setApiUrl(savedUrl);
      }
    },
    [textSettings.server_urls, updateCurrentProfile, updateGlobalSetting],
  );

  const handleApiUrlChange = useCallback(
    (value: string) => {
      setApiUrl(value);
      setConnectionStatus(undefined);
      const apiType = selectedProfile?.api || textSettings.type;
      persistApiUrl(value, apiType);
    },
    [persistApiUrl, selectedProfile?.api, textSettings.type],
  );

  const handleApiKeyChange = useCallback((value: string) => {
    setApiKeyInput(value);
  }, []);

  const handleConnectClick = async () => {
    setConnectionStatus(undefined);

    const url =
      apiUrl.trim() ||
      selectedProfile?.['api-url'] ||
      textSettings.server_urls?.[textSettings.type];
    if (!url) {
      toastr.warning('Enter an API URL.');
      return;
    }

    const status = await getTextGenStatus(url);

    setConnectionStatus(status);
    setOnlineStatus(status ? status : 'no_connection');

    if (!status) return;

    // Api returned a model name, store it in profile
    updateCurrentProfile({ model: status });
  };

  const handleAutoConnectClick = (value: boolean) => {
    setAutoConnectState(value);
    SillyTavern.getContext().extensionSettings.autoConnect = value;
    saveSettingsDebounced();
  };

  const handleDeriveContextClick = (value: boolean) => {
    setDeriveContextState(value);
    SillyTavern.getContext().powerUserSettings.context_size_derived = value;
    saveSettingsDebounced();
  };

  return (
    <div>
      <h3>API Type</h3>
      <Select
        options={options}
        onChange={handleTypeChange}
        value={textSettings.type}
      />

      <Divider />
      <Input
        label="API KEY"
        placeholder={getSecretLabelById(
          selectedProfile?.['secret-id'] ?? 'Enter your API Key',
        )}
        value={apiKeyInput}
        onChange={handleApiKeyChange}
        type="password"
        disabled={true}
      />

      <Input
        style={{ marginTop: '12px' }}
        label="API URL"
        placeholder="Enter your API URL"
        value={apiUrl}
        onChange={handleApiUrlChange}
        type="text"
      />

      <div className="mt-4 flex flex-col gap-2">
        <Checkbox
          label="Derive Contextsize from Backend"
          checked={deriveContextState}
          onChange={handleDeriveContextClick}
        />
        <Checkbox
          label="Auto Connect to last Server"
          checked={autoConnectState}
          onChange={handleAutoConnectClick}
        />
      </div>

      <div className="flex items-center space-x-4 my-4">
        <Button label="Connect" onClick={handleConnectClick} />
        {connectionStatus !== undefined && (
          <div
            className={`text-sm font-medium ${connectionStatus ? 'text-green-400' : 'text-red-400'}`}
          >
            Server is {connectionStatus ? 'Online!' : 'Offline'}
            {connectionStatus && (
              <div className="text-gray-400 text-xs font-normal mt-1">
                Model: {connectionStatus}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default memo(TextGenerationSettings);
