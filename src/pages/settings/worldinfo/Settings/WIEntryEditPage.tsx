import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import Button, {
  ButtonLook,
} from '../../../../components/common/Button/Button';
import Checkbox from '../../../../components/common/Checkbox/Checkbox';
import Divider from '../../../../components/common/Divider/Divider';
import IconButton from '../../../../components/common/IconButton/IconButton';
import Input from '../../../../components/common/Input/Input';
import Search from '../../../../components/common/search/search';
import Select from '../../../../components/common/Select/Select';
import { usePopup } from '../../../../providers/popupProvider';
import {
  createWorldInfoEntry,
  loadWorldInfo,
  saveWorldInfo,
} from '../../../../st/worldInfo';

interface WIEntryEditPageProps {
  entry: string;
  onSave: (entry: string) => void;
  onCancel: () => void;
}

interface WorldInfoEntryRecord {
  uid: number;
  key: string[];
  keysecondary: string[];
  comment: string;
  content: string;
  constant: boolean;
  vectorized: boolean;
  selective: boolean;
  selectiveLogic: number;
  order: number;
  position: number;
  disable: boolean;
  probability: number;
  depth: number;
  role: number;
  outletName: string;
  [extraKey: string]: unknown;
}

interface WorldInfoBookData {
  entries: Record<string, WorldInfoEntryRecord>;
  [extraKey: string]: unknown;
}

const POSITION_OPTIONS = [
  { value: 0, label: 'Before Char Defs' },
  { value: 1, label: 'After Char Defs' },
  { value: 5, label: 'Before Example Messages' },
  { value: 6, label: 'After Example Messages' },
  { value: 2, label: "Top of Author's Note" },
  { value: 3, label: "Bottom of Author's Note" },
  { value: 4, label: '@ Depth' },
  { value: 7, label: 'Outlet' },
];

const SELECTIVE_LOGIC_OPTIONS = [
  { value: 0, label: 'AND ANY' },
  { value: 1, label: 'NOT ALL' },
  { value: 2, label: 'NOT ANY' },
  { value: 3, label: 'AND ALL' },
];

const ROLE_OPTIONS = [
  { value: 0, label: 'System' },
  { value: 1, label: 'User' },
  { value: 2, label: 'Assistant' },
];

const STRATEGY_OPTIONS = [
  { value: 'selective', label: 'Normal (Keyword)' },
  { value: 'constant', label: 'Constant' },
  { value: 'vectorized', label: 'Vectorized' },
];

const parseKeys = (raw: string): string[] =>
  raw
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

const getStrategy = (item: WorldInfoEntryRecord): string => {
  if (item.constant) return 'constant';
  if (item.vectorized) return 'vectorized';
  return 'selective';
};

const WIEntryEditPage = ({ entry, onSave, onCancel }: WIEntryEditPageProps) => {
  const { openPopup } = usePopup();
  const [bookData, setBookData] = useState<WorldInfoBookData | null>(null);
  const [loadedEntry, setLoadedEntry] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);

  const isLoading = loadedEntry !== entry;

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve(loadWorldInfo(entry))
      .then((loaded) => {
        if (cancelled) return;
        const normalized: WorldInfoBookData =
          loaded && typeof loaded === 'object'
            ? {
                ...(loaded as WorldInfoBookData),
                entries: { ...((loaded as WorldInfoBookData).entries || {}) },
              }
            : { entries: {} };
        setBookData(normalized);
        const firstUid = Object.keys(normalized.entries)[0] ?? null;
        setSelectedUid(firstUid);
        setIsDirty(false);
      })
      .catch((error) => {
        if (cancelled) return;
        dislog.error('Failed to load World Info book:', error);
        toastr.error('Could not load World Info entries.');
        setBookData({ entries: {} });
      })
      .finally(() => {
        if (!cancelled) setLoadedEntry(entry);
      });

    return () => {
      cancelled = true;
    };
  }, [entry]);

  const entryList = useMemo(() => {
    if (!bookData) return [];
    const list = Object.entries(bookData.entries).map(([uidKey, item]) => ({
      uidKey,
      item,
    }));
    const query = searchQuery.trim().toLowerCase();
    if (!query) return list;

    return list.filter(({ item }) => {
      const haystack = [
        item.comment || '',
        ...(item.key || []),
        ...(item.keysecondary || []),
        item.content || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [bookData, searchQuery]);

  const selectedEntry =
    selectedUid && bookData ? (bookData.entries[selectedUid] ?? null) : null;

  const updateSelectedEntry = useCallback(
    (patch: Partial<WorldInfoEntryRecord>) => {
      if (!selectedUid) return;
      setBookData((prev) => {
        if (!prev || !prev.entries[selectedUid]) return prev;
        return {
          ...prev,
          entries: {
            ...prev.entries,
            [selectedUid]: {
              ...prev.entries[selectedUid]!,
              ...patch,
            },
          },
        };
      });
      setIsDirty(true);
    },
    [selectedUid],
  );

  const handleToggleEntryDisabled = useCallback(
    (uidKey: string, enabled: boolean) => {
      setBookData((prev) => {
        if (!prev || !prev.entries[uidKey]) return prev;
        return {
          ...prev,
          entries: {
            ...prev.entries,
            [uidKey]: {
              ...prev.entries[uidKey]!,
              disable: !enabled,
            },
          },
        };
      });
      setIsDirty(true);
    },
    [],
  );

  const handleAddEntry = useCallback(() => {
    if (!bookData) return;
    const cloned: WorldInfoBookData = {
      ...bookData,
      entries: { ...bookData.entries },
    };

    let created: WorldInfoEntryRecord | undefined;
    if (typeof createWorldInfoEntry === 'function') {
      created = createWorldInfoEntry(entry, cloned) as
        WorldInfoEntryRecord | undefined;
    }

    if (!created) {
      const numericIds = Object.keys(cloned.entries)
        .map((k) => Number(k))
        .filter((n) => Number.isFinite(n));
      const nextUid = numericIds.length > 0 ? Math.max(...numericIds) + 1 : 0;
      created = {
        uid: nextUid,
        key: [],
        keysecondary: [],
        comment: '',
        content: '',
        constant: false,
        vectorized: false,
        selective: true,
        selectiveLogic: 0,
        order: 100,
        position: 0,
        disable: false,
        probability: 100,
        depth: 4,
        role: 0,
        outletName: '',
      };
      cloned.entries[String(nextUid)] = created;
    }

    setBookData(cloned);
    setSelectedUid(String(created.uid));
    setIsDirty(true);
  }, [bookData, entry]);

  const handleDeleteEntry = useCallback(
    (uidKey: string, label: string) => {
      openPopup(null, {
        title: 'Delete Entry',
        description: `Delete "${label}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        confirmVariant: 'danger',
        onCancel: () => {},
        onConfirm: () => {
          setBookData((prev) => {
            if (!prev) return prev;
            const nextEntries = { ...prev.entries };
            delete nextEntries[uidKey];
            if (selectedUid === uidKey) {
              setSelectedUid(Object.keys(nextEntries)[0] ?? null);
            }
            return { ...prev, entries: nextEntries };
          });
          setIsDirty(true);
        },
      });
    },
    [openPopup, selectedUid],
  );

  const handleSave = useCallback(async () => {
    if (!bookData) return;
    setIsSaving(true);
    try {
      await saveWorldInfo(entry, bookData, true);
      setIsDirty(false);
      toastr.success('World Info saved.');
      onSave(entry);
    } catch (error) {
      dislog.error('Failed to save World Info:', error);
      toastr.error('Could not save World Info.');
    } finally {
      setIsSaving(false);
    }
  }, [bookData, entry, onSave]);

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center p-8 text-gray-400">
        Loading World Info...
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col gap-3 p-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Button label="< Back" onClick={onCancel} look={ButtonLook.LINK} />
          <h2 className="text-lg font-semibold truncate">{entry}</h2>
        </div>

        <div className="flex items-center gap-2">
          <Button
            label="Add Entry"
            onClick={handleAddEntry}
            look={ButtonLook.SECONDARY}
          />
          <Button
            label={isSaving ? 'Saving...' : isDirty ? 'Save *' : 'Save'}
            onClick={handleSave}
            disabled={isSaving}
            look={ButtonLook.PRIMARY}
          />
        </div>
      </div>

      <Divider />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-0 flex-1">
        <div className="flex flex-col gap-2 border border-lighter rounded-lg p-2 max-h-[65vh] overflow-hidden">
          <Search onInput={setSearchQuery} placeholder="Search entries" />
          <div className="overflow-y-auto space-y-1 flex-1 pr-1">
            {entryList.length === 0 ? (
              <div className="text-sm text-gray-400 text-center py-6">
                No entries.
              </div>
            ) : (
              entryList.map(({ uidKey, item }) => {
                const displayTitle =
                  item.comment?.trim() ||
                  (item.key?.length ? item.key.join(', ') : `Entry #${uidKey}`);
                const isSelected = uidKey === selectedUid;
                return (
                  <div
                    key={uidKey}
                    className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blurple/30 border border-blurple'
                        : 'hover:bg-lighter border border-transparent'
                    }`}
                    onClick={() => setSelectedUid(uidKey)}
                  >
                    <div
                      className="flex items-center gap-2 min-w-0 flex-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        label=""
                        checked={!item.disable}
                        onChange={(checked) =>
                          handleToggleEntryDisabled(uidKey, checked)
                        }
                      />
                      <span
                        className={`text-sm truncate flex-1 ${
                          item.disable ? 'opacity-50 line-through' : ''
                        }`}
                        onClick={() => setSelectedUid(uidKey)}
                      >
                        {displayTitle}
                      </span>
                    </div>
                    <IconButton
                      faIcon="fa-solid fa-trash"
                      color="salmon"
                      size={14}
                      tooltip="Delete entry"
                      onClick={(e) => {
                        e?.stopPropagation();
                        handleDeleteEntry(uidKey, displayTitle);
                      }}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-2 border border-lighter rounded-lg p-4 overflow-y-auto max-h-[65vh]">
          {!selectedEntry ? (
            <div className="text-sm text-gray-400 text-center py-12">
              Select or add an entry.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs uppercase text-gray-400 font-semibold">
                  Entry #{selectedEntry.uid}
                </span>
                <Checkbox
                  label="Enabled"
                  checked={!selectedEntry.disable}
                  onChange={(checked) =>
                    updateSelectedEntry({ disable: !checked })
                  }
                />
              </div>

              <Input
                label="Title / Memo"
                placeholder="Optional memo"
                value={selectedEntry.comment || ''}
                onChange={(val) => updateSelectedEntry({ comment: val })}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium">Strategy</label>
                  <Select
                    options={STRATEGY_OPTIONS}
                    value={getStrategy(selectedEntry)}
                    onChange={(val) =>
                      updateSelectedEntry({
                        constant: val === 'constant',
                        vectorized: val === 'vectorized',
                      })
                    }
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium">Position</label>
                  <Select
                    options={POSITION_OPTIONS}
                    value={selectedEntry.position ?? 0}
                    onChange={(val) =>
                      updateSelectedEntry({ position: Number(val) })
                    }
                  />
                </div>
              </div>

              {selectedEntry.position === 4 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                    label="Depth"
                    type="number"
                    value={String(selectedEntry.depth ?? 4)}
                    onChange={(val) =>
                      updateSelectedEntry({ depth: Number(val) || 0 })
                    }
                  />
                  <div className="flex flex-col gap-1">
                    <label className="text-sm font-medium">Role</label>
                    <Select
                      options={ROLE_OPTIONS}
                      value={selectedEntry.role ?? 0}
                      onChange={(val) =>
                        updateSelectedEntry({ role: Number(val) })
                      }
                    />
                  </div>
                </div>
              )}

              {selectedEntry.position === 7 && (
                <Input
                  label="Outlet Name"
                  placeholder="Outlet identifier"
                  value={selectedEntry.outletName || ''}
                  onChange={(val) => updateSelectedEntry({ outletName: val })}
                />
              )}

              <Input
                label="Primary Keys"
                placeholder="Comma-separated keywords"
                value={(selectedEntry.key || []).join(', ')}
                onChange={(val) => updateSelectedEntry({ key: parseKeys(val) })}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  label="Secondary Keys"
                  placeholder="Optional comma-separated keywords"
                  value={(selectedEntry.keysecondary || []).join(', ')}
                  onChange={(val) =>
                    updateSelectedEntry({ keysecondary: parseKeys(val) })
                  }
                />
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium">Selective Logic</label>
                  <Select
                    options={SELECTIVE_LOGIC_OPTIONS}
                    value={selectedEntry.selectiveLogic ?? 0}
                    onChange={(val) =>
                      updateSelectedEntry({ selectiveLogic: Number(val) })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Order"
                  type="number"
                  value={String(selectedEntry.order ?? 100)}
                  onChange={(val) =>
                    updateSelectedEntry({ order: Number(val) || 0 })
                  }
                />
                <Input
                  label="Trigger %"
                  type="number"
                  value={String(selectedEntry.probability ?? 100)}
                  onChange={(val) =>
                    updateSelectedEntry({
                      probability: Math.max(0, Math.min(100, Number(val) || 0)),
                    })
                  }
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium">Content</label>
                <textarea
                  className="w-full min-h-40 p-2 rounded-md bg-input-bg border border-input-outline text-white resize-y"
                  placeholder="Entry text inserted into the prompt"
                  value={selectedEntry.content || ''}
                  onChange={(e) =>
                    updateSelectedEntry({ content: e.target.value })
                  }
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(WIEntryEditPage);
