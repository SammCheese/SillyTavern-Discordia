import { memo, useCallback, useMemo, useState } from 'react';
import { saveWorldInfo } from '../service/worldinfo';
import GlobalWorldInfoSettings from '../Settings/GlobalWorldInfoSettings';

import {
  createNewWorldInfo,
  deleteWorldInfo,
  getWorldInfoSettings,
  worldInfoModule,
} from '../../../../st/worldInfo';
import WIEntryContainer from './../components/WIEntryContainer';
import { usePopup } from '../../../../providers/popupProvider';

import Divider from '../../../../components/common/Divider/Divider';
import Accordion from '../../../../components/common/Accordion/Accordion';
import Button from '../../../../components/common/Button/Button';
import Input from '../../../../components/common/Input/Input';

interface WIOverviewSettingsProps {
  onSelectWorldInfo?: (worldInfo: string) => void;
}

const WIOverviewSettings = ({ onSelectWorldInfo }: WIOverviewSettingsProps) => {
  const { openPopup, closePopup } = usePopup();
  const worldInfoSettings = useMemo(() => getWorldInfoSettings(), []);
  const [availableWorldInfos, setAvailableWorldInfos] = useState<string[]>(
    () => [...(worldInfoModule.world_names ?? [])],
  );

  const [globalWorldInfo, setGlobalWorldInfo] = useState<string[]>(
    () =>
      worldInfoSettings?.world_info?.globalSelect ??
      worldInfoModule.selected_world_info ??
      [],
  );
  const [settings, setSettings] = useState(worldInfoSettings);
  const [newBookName, setNewBookName] = useState('');

  const handleCreateBook = useCallback(async () => {
    const trimmed = newBookName.trim();
    if (!trimmed) {
      toastr.warning('Enter a lorebook name.');
      return;
    }
    if (availableWorldInfos.includes(trimmed)) {
      toastr.warning('A lorebook with that name already exists.');
      return;
    }

    try {
      const created = await createNewWorldInfo(trimmed, { interactive: false });
      if (created) {
        setAvailableWorldInfos((prev) =>
          prev.includes(trimmed) ? prev : [...prev, trimmed],
        );
        setNewBookName('');
        toastr.success('Lorebook created.');
      }
    } catch (error) {
      dislog.error('Failed to create World Info book:', error);
      toastr.error('Could not create lorebook.');
    }
  }, [availableWorldInfos, newBookName]);

  const handleSettingsChange = useCallback(
    (key: string, value: string | boolean | number | undefined) => {
      setSettings((prev) => {
        const updatedSettings = {
          ...prev,
          [key]: value,
        };
        void saveWorldInfo(updatedSettings, globalWorldInfo);
        return updatedSettings;
      });
    },
    [globalWorldInfo],
  );

  const activeEntries = useMemo(
    () => availableWorldInfos.filter((info) => globalWorldInfo.includes(info)),
    [availableWorldInfos, globalWorldInfo],
  );

  const inactiveEntries = useMemo(
    () => availableWorldInfos.filter((info) => !globalWorldInfo.includes(info)),
    [availableWorldInfos, globalWorldInfo],
  );

  const handleActiveChange = useCallback(
    (entry: string, isActive: boolean) => {
      let updatedGlobalWorldInfo = [...globalWorldInfo];
      if (isActive) {
        updatedGlobalWorldInfo.push(entry);
      } else {
        updatedGlobalWorldInfo = updatedGlobalWorldInfo.filter(
          (info) => info !== entry,
        );
      }
      setGlobalWorldInfo(updatedGlobalWorldInfo);
      saveWorldInfo(settings, updatedGlobalWorldInfo);
    },
    [globalWorldInfo, settings],
  );

  const handleDelete = useCallback(
    (entry: string) => {
      openPopup(null, {
        title: 'Confirm Deletion',
        description: `Are you sure you want to delete the world info entry "${entry}"? This action cannot be undone.`,
        confirmVariant: 'danger',
        confirmText: 'Delete',
        onConfirm: async () => {
          const updatedGlobalWorldInfo = globalWorldInfo.filter(
            (info) => info !== entry,
          );
          setGlobalWorldInfo(updatedGlobalWorldInfo);
          await deleteWorldInfo(entry);
          setAvailableWorldInfos((prev) =>
            prev.filter((info) => info !== entry),
          );
          await saveWorldInfo(settings, updatedGlobalWorldInfo);
          closePopup();
        },
        onCancel: () => closePopup(),
      });
    },
    [openPopup, globalWorldInfo, settings, closePopup],
  );

  return (
    <div className="wi-overview-settings">
      <div className="mb-6">
        <div className="mb-4">
          <Accordion title="Global World Info Settings">
            <GlobalWorldInfoSettings
              settings={settings}
              handleSettingsChange={handleSettingsChange}
            />
          </Accordion>
        </div>

        <Divider />

        <div className="mb-4 flex items-end gap-2">
          <div className="grow">
            <Input
              label="New Lorebook"
              placeholder="Lorebook name"
              value={newBookName}
              onChange={setNewBookName}
            />
          </div>
          <Button label="Create" onClick={handleCreateBook} />
        </div>

        <div className="mb-4">
          <WIEntryContainer
            title="Active World Info Entries"
            entries={activeEntries}
            isActiveContainer={true}
            onEdit={onSelectWorldInfo}
            onDelete={handleDelete}
            onChangeActive={handleActiveChange}
          />
        </div>

        <div className="mb-4">
          <WIEntryContainer
            title="Inactive World Info Entries"
            entries={inactiveEntries}
            isActiveContainer={false}
            onEdit={onSelectWorldInfo}
            onDelete={handleDelete}
            onChangeActive={handleActiveChange}
          />
        </div>
      </div>
    </div>
  );
};

export default memo(WIOverviewSettings);
