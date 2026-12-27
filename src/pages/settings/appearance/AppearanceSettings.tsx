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
import Select from '../../../components/common/Select/Select';
import { useSTEvents } from '../../../hooks/useSTEvents';
import { usePopup } from '../../../providers/popupProvider';
import { backgroundsModule, getBackgrounds } from '../../../st/backgrounds';
import {
  eventSource,
  event_types,
  getRequestHeaders,
  getThumbnailUrl,
  saveSettingsDebounced,
} from '../../../st/script';

const SettingsFrame = lazy(() => import('../base/Base'));

interface BackgroundItem {
  filename: string;
  isAnimated: boolean;
}

const FITTING_OPTIONS = [
  { value: 'classic', label: 'Classic' },
  { value: 'cover', label: 'Cover' },
  { value: 'contain', label: 'Contain' },
  { value: 'stretch', label: 'Stretch' },
  { value: 'center', label: 'Center' },
];

const TRANSPARENT_BG = '__transparent.png';

const AppearanceSettings = () => {
  const { openPopup } = usePopup();
  const [backgrounds, setBackgrounds] = useState<BackgroundItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBackground, setActiveBackground] = useState<string>(
    () => backgroundsModule.background_settings?.name || '',
  );
  const [fitting, setFitting] = useState<string>(
    () => backgroundsModule.background_settings?.fitting || 'classic',
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchBackgrounds = useCallback(async () => {
    const response = await fetch('/api/backgrounds/all', {
      method: 'POST',
      headers: getRequestHeaders(),
      body: JSON.stringify({}),
    });
    if (!response.ok) {
      throw new Error(response.statusText);
    }
    const data = (await response.json()) as {
      images?: Array<string | { filename: string; isAnimated?: boolean }>;
    };
    return (data.images || []).map((item) =>
      typeof item === 'string'
        ? { filename: item, isAnimated: false }
        : { filename: item.filename, isAnimated: Boolean(item.isAnimated) },
    );
  }, []);

  const loadBackgroundList = useCallback(async () => {
    setIsLoading(true);
    try {
      const items = await fetchBackgrounds();
      setBackgrounds(items);
    } catch (error) {
      dislog.error('Failed to load backgrounds:', error);
      toastr.error('Could not load backgrounds.');
    } finally {
      setIsLoading(false);
    }
  }, [fetchBackgrounds]);

  useEffect(() => {
    let cancelled = false;
    void fetchBackgrounds()
      .then((items) => {
        if (!cancelled) setBackgrounds(items);
      })
      .catch((error) => {
        if (cancelled) return;
        dislog.error('Failed to load backgrounds:', error);
        toastr.error('Could not load backgrounds.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
      saveSettingsDebounced();
    };
  }, [fetchBackgrounds]);

  useSTEvents(
    useMemo(
      () => ({
        [event_types.BACKGROUND_CHANGED]: () => {
          setActiveBackground(
            backgroundsModule.background_settings?.name || '',
          );
        },
      }),
      [],
    ),
  );

  const filteredBackgrounds = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return backgrounds;
    return backgrounds.filter((bg) =>
      bg.filename.toLowerCase().includes(query),
    );
  }, [backgrounds, searchQuery]);

  const handleSelectBackground = useCallback((filename: string) => {
    setActiveBackground(filename);

    const escaped =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(filename)
        : filename.replace(/"/g, '\\"');
    // Scope to #bg_menu_content so we never accidentally click #background_template.
    const nativeTile = document.querySelector<HTMLElement>(
      `#bg_menu_content .bg_example[bgfile="${escaped}"]`,
    );
    if (nativeTile && filename !== TRANSPARENT_BG) {
      nativeTile.click();
      return;
    }

    const encodedUrl = `url("backgrounds/${encodeURIComponent(filename)}")`;
    const context = SillyTavern.getContext();
    const metadata = context.chatMetadata as
      Record<string, unknown> | undefined;
    const isLocked = Boolean(metadata?.custom_background);

    if (filename === TRANSPARENT_BG && isLocked && metadata) {
      delete metadata.custom_background;
      context.saveMetadata?.();
    } else if (isLocked && metadata) {
      metadata.custom_background = encodedUrl;
      context.saveMetadata?.();
    }

    const bgEl = document.getElementById('bg1');
    if (bgEl) {
      bgEl.style.backgroundImage =
        filename === TRANSPARENT_BG ? 'none' : encodedUrl;
    }

    if (backgroundsModule.background_settings) {
      backgroundsModule.background_settings.name = filename;
      backgroundsModule.background_settings.url = encodedUrl;
    }

    eventSource.emit(event_types.BACKGROUND_CHANGED, encodedUrl);
    saveSettingsDebounced();
  }, []);

  const handleFittingChange = useCallback((value: string | number) => {
    const nextFitting = String(value);
    setFitting(nextFitting);

    const nativeSelect = document.getElementById(
      'background_fitting',
    ) as HTMLSelectElement | null;
    if (nativeSelect) {
      nativeSelect.value = nextFitting;
      nativeSelect.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    const bgEl = document.getElementById('bg1');
    if (bgEl) {
      for (const opt of ['cover', 'contain', 'stretch', 'center']) {
        bgEl.classList.toggle(opt, opt === nextFitting);
      }
    }
    if (backgroundsModule.background_settings) {
      backgroundsModule.background_settings.fitting = nextFitting;
    }
    saveSettingsDebounced();
  }, []);

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleUploadFile = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append('avatar', file);
        const response = await fetch('/api/backgrounds/upload', {
          method: 'POST',
          headers: getRequestHeaders({ omitContentType: true }),
          body: formData,
          cache: 'no-cache',
        });
        if (!response.ok) {
          throw new Error(response.statusText);
        }
        toastr.success('Background uploaded.');
        await loadBackgroundList();
        void Promise.resolve(getBackgrounds?.()).catch(() => {});
      } catch (error) {
        dislog.error('Failed to upload background:', error);
        toastr.error('Could not upload background.');
      } finally {
        setIsUploading(false);
      }
    },
    [loadBackgroundList],
  );

  const handleDeleteBackground = useCallback(
    (filename: string) => {
      openPopup(null, {
        title: 'Delete Background',
        description: `Delete "${filename}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        confirmVariant: 'danger',
        onCancel: () => {},
        onConfirm: async () => {
          try {
            const response = await fetch('/api/backgrounds/delete', {
              method: 'POST',
              headers: getRequestHeaders(),
              body: JSON.stringify({ bg: filename }),
            });
            if (!response.ok) {
              throw new Error(response.statusText);
            }
            setBackgrounds((prev) =>
              prev.filter((bg) => bg.filename !== filename),
            );
            if (activeBackground === filename) {
              handleSelectBackground(TRANSPARENT_BG);
            }
            toastr.success('Background deleted.');
            void Promise.resolve(getBackgrounds?.()).catch(() => {});
          } catch (error) {
            dislog.error('Failed to delete background:', error);
            toastr.error('Could not delete background.');
          }
        },
      });
    },
    [activeBackground, handleSelectBackground, openPopup],
  );

  return (
    <SettingsFrame title="Backgrounds">
      <div className="settings-section flex flex-col gap-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/mp4,video/webm"
          className="hidden"
          onChange={handleUploadFile}
        />

        <div className="flex flex-wrap items-end gap-3">
          <div className="grow min-w-48">
            <Search onInput={setSearchQuery} placeholder="Search backgrounds" />
          </div>
          <div className="w-40">
            <label className="block text-xs text-gray-400 mb-1">Fitting</label>
            <Select
              options={FITTING_OPTIONS}
              value={fitting}
              onChange={handleFittingChange}
            />
          </div>
          <Button
            label={isUploading ? 'Uploading...' : 'Upload'}
            onClick={handleUploadClick}
            disabled={isUploading}
          />
          <Button
            label="Clear"
            look={ButtonLook.SECONDARY}
            onClick={() => handleSelectBackground(TRANSPARENT_BG)}
          />
        </div>

        <Divider />

        {isLoading ? (
          <div className="text-gray-400 text-center py-12">
            Loading backgrounds...
          </div>
        ) : filteredBackgrounds.length === 0 ? (
          <div className="text-gray-400 text-center py-12">
            No backgrounds found.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredBackgrounds.map(({ filename }) => {
              const isSelected = activeBackground === filename;
              const thumbUrl = getThumbnailUrl('bg', filename);
              const displayName = filename.replace(/\.[^.]+$/, '');

              return (
                <div
                  key={filename}
                  className={`group relative rounded-lg overflow-hidden border transition-colors ${
                    isSelected
                      ? 'border-blurple ring-2 ring-blurple'
                      : 'border-lighter hover:border-white/40'
                  }`}
                >
                  <button
                    type="button"
                    className="block w-full text-left bg-transparent border-none p-0 cursor-pointer"
                    onClick={() => handleSelectBackground(filename)}
                  >
                    <img
                      src={thumbUrl}
                      alt={displayName}
                      loading="lazy"
                      className="w-full aspect-video object-cover bg-black/30"
                    />
                    <div className="px-2 py-1 text-xs truncate bg-black/40 text-white">
                      {displayName}
                    </div>
                  </button>

                  {filename !== TRANSPARENT_BG && (
                    <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity bg-black/70 rounded">
                      <IconButton
                        faIcon="fa-solid fa-trash"
                        color="salmon"
                        size={14}
                        tooltip="Delete background"
                        onClick={(e) => {
                          e?.stopPropagation();
                          handleDeleteBackground(filename);
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SettingsFrame>
  );
};

export default memo(AppearanceSettings);
