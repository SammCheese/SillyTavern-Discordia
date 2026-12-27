import { memo, useCallback, useRef, type ChangeEvent } from 'react';
import Button, {
  ButtonLook,
} from '../../../../components/common/Button/Button';
import { usePopup } from '../../../../providers/popupProvider';
import {
  type ConnectionProfile,
  type MainAPIValues,
} from '../hooks/connectionManager';
import { eventSource, event_types } from '../../../../st/script';

interface ProfileActionsProps {
  profiles: ConnectionProfile[];
  selectedProfile?: ConnectionProfile;
  currentApi: MainAPIValues;
  onSetProfiles: (profiles: ConnectionProfile[]) => void;
  onSelectProfile: (profileId: string) => void;
  onUpdateProfile: (...updates: Partial<ConnectionProfile>[]) => void;
  onDeleteProfile: (profileId: string) => void;
  onImportProfiles: (incoming: ConnectionProfile[]) => number;
}

const API_TO_MODE: Record<MainAPIValues, string> = {
  openai: 'cc',
  textgenerationwebui: 'tc',
  novel: 'na',
  koboldhorde: 'ah',
  kobold: 'kc',
};

const triggerNativeButton = (id: string): boolean => {
  const el = document.getElementById(id);
  if (!el) return false;
  el.click();
  return true;
};

const ProfileActions = ({
  profiles,
  selectedProfile,
  currentApi,
  onSetProfiles,
  onSelectProfile,
  onUpdateProfile,
  onDeleteProfile,
  onImportProfiles,
}: ProfileActionsProps) => {
  const { openPopup } = usePopup();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasSelection = Boolean(selectedProfile);

  const handleSave = useCallback(() => {
    if (!selectedProfile) {
      toastr.warning('No profile selected.');
      return;
    }
    if (triggerNativeButton('update_connection_profile')) return;
    onUpdateProfile({});
    toastr.success('Connection profile saved.');
  }, [selectedProfile, onUpdateProfile]);

  const handleNew = useCallback(() => {
    if (triggerNativeButton('create_connection_profile')) return;

    let nameValue = '';
    openPopup(
      <div className="py-2">
        <input
          type="text"
          className="w-full p-2 rounded bg-input-bg border border-input-outline text-white"
          placeholder="Profile name"
          autoFocus
          onChange={(e) => {
            nameValue = e.target.value;
          }}
        />
      </div>,
      {
        title: 'New Profile',
        confirmText: 'Create',
        cancelText: 'Cancel',
        onCancel: () => {},
        onConfirm: () => {
          const trimmed = nameValue.trim();
          if (!trimmed) {
            toastr.warning('Profile name cannot be empty.');
            return;
          }
          if (profiles.some((p) => p.name === trimmed)) {
            toastr.error('A profile with that name already exists.');
            return;
          }
          const created: ConnectionProfile = {
            id: crypto.randomUUID(),
            name: trimmed,
            mode: API_TO_MODE[currentApi] || 'cc',
          };
          onSetProfiles([...profiles, created]);
          onSelectProfile(created.id);
          eventSource.emit(event_types.CONNECTION_PROFILE_CREATED, created);
          toastr.success('Connection profile created.');
        },
      },
    );
  }, [currentApi, onSelectProfile, onSetProfiles, openPopup, profiles]);

  const handleRename = useCallback(() => {
    if (!selectedProfile) {
      toastr.warning('No profile selected.');
      return;
    }
    if (triggerNativeButton('edit_connection_profile')) return;

    let nameValue = selectedProfile.name ?? '';
    openPopup(
      <div className="py-2">
        <input
          type="text"
          className="w-full p-2 rounded bg-input-bg border border-input-outline text-white"
          defaultValue={nameValue}
          placeholder="Profile name"
          autoFocus
          onChange={(e) => {
            nameValue = e.target.value;
          }}
        />
      </div>,
      {
        title: 'Rename Profile',
        confirmText: 'Save',
        cancelText: 'Cancel',
        onCancel: () => {},
        onConfirm: () => {
          const trimmed = nameValue.trim();
          if (!trimmed) {
            toastr.warning('Profile name cannot be empty.');
            return;
          }
          if (
            trimmed !== selectedProfile.name &&
            profiles.some((p) => p.name === trimmed)
          ) {
            toastr.error('A profile with that name already exists.');
            return;
          }
          onUpdateProfile({ name: trimmed });
          toastr.success('Connection profile renamed.');
        },
      },
    );
  }, [onUpdateProfile, openPopup, profiles, selectedProfile]);

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleImportFile = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as unknown;
        const list = Array.isArray(parsed)
          ? (parsed as ConnectionProfile[])
          : [parsed as ConnectionProfile];
        const count = onImportProfiles(list);
        if (count === 0) {
          toastr.error('Invalid profile file.');
          return;
        }
        toastr.success(`Imported ${count} profile(s).`);
      } catch {
        toastr.error('Could not read profile file.');
      }
    },
    [onImportProfiles],
  );

  const handleExport = useCallback(() => {
    if (!selectedProfile) {
      toastr.warning('No profile selected.');
      return;
    }

    const safeName = (selectedProfile.name || 'connection-profile').replace(
      /[^a-zA-Z0-9._-]/g,
      '_',
    );
    const blob = new Blob([JSON.stringify(selectedProfile, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${safeName}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }, [selectedProfile]);

  const handleDelete = useCallback(() => {
    if (!selectedProfile) {
      toastr.warning('No profile selected.');
      return;
    }
    if (triggerNativeButton('delete_connection_profile')) return;

    openPopup(null, {
      title: 'Delete Profile',
      description: `Delete "${selectedProfile.name || 'this profile'}"? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      confirmVariant: 'danger',
      onCancel: () => {},
      onConfirm: () => {
        onDeleteProfile(selectedProfile.id);
        toastr.success('Connection profile deleted.');
      },
    });
  }, [onDeleteProfile, openPopup, selectedProfile]);

  return (
    <div className="flex flex-wrap gap-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleImportFile}
      />
      <Button
        label="Save"
        look={ButtonLook.PRIMARY}
        onClick={handleSave}
        disabled={!hasSelection}
      />
      <Button label="New" look={ButtonLook.SECONDARY} onClick={handleNew} />
      <Button
        label="Rename"
        look={ButtonLook.SECONDARY}
        onClick={handleRename}
        disabled={!hasSelection}
      />
      <Button
        label="Import"
        look={ButtonLook.SECONDARY}
        onClick={handleImportClick}
      />
      <Button
        label="Export"
        look={ButtonLook.SECONDARY}
        onClick={handleExport}
        disabled={!hasSelection}
      />
      <Button
        label="Delete"
        look={ButtonLook.DANGER}
        onClick={handleDelete}
        disabled={!hasSelection}
      />
    </div>
  );
};

export default memo(ProfileActions);
