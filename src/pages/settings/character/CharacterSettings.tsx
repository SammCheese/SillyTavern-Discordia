import {
  lazy,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import Button, { ButtonLook } from '../../../components/common/Button/Button';
import Divider from '../../../components/common/Divider/Divider';
import IconButton from '../../../components/common/IconButton/IconButton';
import Search from '../../../components/common/search/search';
import GroupAvatar from '../../../components/groupAvatar/GroupAvatar';
import { useEntitySelection } from '../../../components/servers/hooks/useEntitySelection';
import {
  entityKey,
  getActiveEntityKey,
  isFavoriteEntity,
  sortAndFilterEntities,
} from '../../../components/servers/services/entitySelection';
import { DISCORDIA_EVENTS } from '../../../events/eventTypes';
import { importCharacter } from '../../../modals/Character/helpers/charImport';
import { useSidebarData } from '../../../providers/contentProviders/sidebarStateProvider';
import { useSettings } from '../../../providers/discordiaSettingsProvider';
import { useModal } from '../../../providers/modalProvider';
import { usePage } from '../../../providers/pageProvider';
import {
  refreshCharacterList,
  toggleCharacterFavorite,
} from '../../../services/characterService';
import {
  default_avatar,
  doNewChat,
  eventSource,
  getThumbnailUrl,
  saveSettingsDebounced,
} from '../../../st/script';

const SettingsFrame = lazy(() => import('../base/Base'));
const CharacterModal = lazy(
  () => import('../../../modals/Character/CharacterModal'),
);
const GroupModal = lazy(() => import('../../../modals/GroupEdit/GroupModal'));

const CharacterSettings = () => {
  const { entities } = useSidebarData();
  const { openModal } = useModal();
  const { closePage } = usePage();
  const { settings } = useSettings();
  const { selectEntity } = useEntitySelection();
  const [searchQuery, setSearchQuery] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      saveSettingsDebounced();
    };
  }, []);

  const activeKey = getActiveEntityKey();

  const activeEntity = useMemo(
    () => entities.find((entity) => entityKey(entity) === activeKey) ?? null,
    [entities, activeKey],
  );

  const visibleEntities = useMemo(
    () =>
      sortAndFilterEntities(
        entities,
        searchQuery,
        settings.behavior.favoritesOnTop,
      ),
    [entities, searchQuery, settings.behavior.favoritesOnTop],
  );

  const handleNewCharacter = useCallback(() => {
    openModal(<CharacterModal type="create" />);
  }, [openModal]);

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleImportFiles = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : [];
      e.target.value = '';
      if (files.length === 0) return;

      setIsImporting(true);
      try {
        for (const file of files) {
          await importCharacter(file, { importTags: true });
        }
        await refreshCharacterList();
      } finally {
        setIsImporting(false);
      }
    },
    [],
  );

  const handleEditEntity = useCallback(
    (entity: Entity) => {
      if (entity.type === 'character') {
        openModal(
          <CharacterModal avatarName={entity.item?.avatar?.toString() || ''} />,
        );
      } else {
        openModal(<GroupModal entity={entity} />);
      }
    },
    [openModal],
  );

  const handleOpenEntity = useCallback(
    (entity: Entity) => {
      selectEntity(entity);
      closePage();
    },
    [selectEntity, closePage],
  );

  const handleToggleFavorite = useCallback(async (entity: Entity) => {
    if (entity.type !== 'character') return;
    const avatarUrl = entity.item?.avatar?.toString();
    if (!avatarUrl) return;
    try {
      await toggleCharacterFavorite(avatarUrl);
      eventSource.emit(DISCORDIA_EVENTS.ENTITY_CHANGED);
    } catch (error) {
      dislog.error('Failed to toggle favorite:', error);
      toastr.error('Could not update favorite status.');
    }
  }, []);

  const handleNewChat = useCallback(() => {
    doNewChat();
    closePage();
  }, [closePage]);

  const renderAvatar = (entity: Entity, sizeClass = 'w-12 h-12') => {
    if (entity.type === 'group') {
      return (
        <div className={`${sizeClass} shrink-0 overflow-hidden rounded-xl`}>
          <GroupAvatar groupItem={entity.item} groupId={entity.id} />
        </div>
      );
    }
    const avatarFile = entity.item?.avatar?.toString();
    const src = avatarFile
      ? getThumbnailUrl('avatar', avatarFile)
      : default_avatar;
    return (
      <img
        src={src}
        alt={entity.item?.name || 'Character'}
        className={`${sizeClass} shrink-0 rounded-xl object-cover`}
        loading="lazy"
      />
    );
  };

  return (
    <SettingsFrame title="Character Management">
      <div className="settings-section flex flex-col gap-4">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".png,.json,.yaml,.yml,.charx,.byaf"
          className="hidden"
          onChange={handleImportFiles}
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="grow min-w-48">
            <Search onInput={setSearchQuery} placeholder="Search characters" />
          </div>
          <Button label="New Character" onClick={handleNewCharacter} />
          <Button
            label={isImporting ? 'Importing...' : 'Import'}
            look={ButtonLook.SECONDARY}
            onClick={handleImportClick}
            disabled={isImporting}
          />
        </div>

        {activeEntity && (
          <>
            <div className="border border-blurple/60 bg-blurple/10 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {renderAvatar(activeEntity, 'w-14 h-14')}
                <div className="min-w-0">
                  <div className="text-xs uppercase text-gray-400 font-semibold">
                    Active{' '}
                    {activeEntity.type === 'group' ? 'Group' : 'Character'}
                  </div>
                  <div className="text-base font-semibold truncate">
                    {activeEntity.item?.name || 'Unnamed'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  label="Edit"
                  look={ButtonLook.SECONDARY}
                  onClick={() => handleEditEntity(activeEntity)}
                />
                <Button
                  label="New Chat"
                  look={ButtonLook.PRIMARY}
                  onClick={handleNewChat}
                />
              </div>
            </div>
            <Divider />
          </>
        )}

        {visibleEntities.length === 0 ? (
          <div className="text-gray-400 text-center py-12">
            No characters found.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {visibleEntities.map((entity) => {
              const key = entityKey(entity);
              const isSelected = key === activeKey;
              const isFav = isFavoriteEntity(entity);

              return (
                <div
                  key={key}
                  className={`flex items-center justify-between gap-2 p-2 rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-blurple bg-blurple/20'
                      : 'border-lighter hover:bg-lighter/50'
                  }`}
                >
                  <button
                    type="button"
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer bg-transparent border-none p-0 text-inherit"
                    onClick={() => handleOpenEntity(entity)}
                  >
                    {renderAvatar(entity)}
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">
                        {entity.item?.name || 'Unnamed'}
                      </div>
                      <div className="text-xs text-gray-400">
                        {entity.type === 'group' ? 'Group' : 'Character'}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {entity.type === 'character' && (
                      <IconButton
                        faIcon={
                          isFav ? 'fa-solid fa-star' : 'fa-regular fa-star'
                        }
                        color={isFav ? '#f5c542' : undefined}
                        size={16}
                        tooltip={isFav ? 'Unfavorite' : 'Favorite'}
                        onClick={() => handleToggleFavorite(entity)}
                      />
                    )}
                    <IconButton
                      faIcon="fa-solid fa-pen"
                      size={15}
                      tooltip="Edit"
                      onClick={() => handleEditEntity(entity)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SettingsFrame>
  );
};

export default memo(CharacterSettings);
