import { memo } from 'react';
import Search from '../../../../components/common/search/search';
import type { UserSettingsCategory, UserSettingsItem } from '../Tabs/Settings';
import SettingsContent from '../Tabs/SettingsContent';

interface DesktopSettingsMenuProps {
  categories: UserSettingsCategory[];
  selectedItem?: UserSettingsItem;
  onSearchQueryChange: (query: string) => void;
  onSelectItem: (item: UserSettingsItem) => void;
}

const SectionHeader = memo(({ title }: { title: string }) => (
  <div className="font-gg-sans-bold text-xs uppercase tracking-wider px-3 mb-1.5 text-gray-400">
    {title}
  </div>
));

const SettingItem = memo(
  ({
    label,
    icon,
    variant = 'default',
    isSelected,
    onClick,
  }: {
    label: string;
    icon?: React.ReactNode | string;
    variant?: 'default' | 'danger';
    isSelected?: boolean;
    onClick?: () => void;
  }) => {
    const variantClasses = {
      default: 'text-gray-300 hover:bg-lighter hover:text-white',
      danger: 'text-red-400 hover:bg-red-600/15 hover:text-red-300',
    };

    return (
      <button
        type="button"
        className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 cursor-pointer transition-colors text-[15px] font-gg-sans-bold ${variantClasses[variant]} ${
          isSelected ? 'bg-lighter text-white' : ''
        }`}
        onClick={onClick}
      >
        {icon && <div className="text-base">{icon}</div>}
        <span className="truncate">{label}</span>
      </button>
    );
  },
);

const DesktopSettingsMenu = ({
  categories,
  selectedItem,
  onSearchQueryChange,
  onSelectItem,
}: DesktopSettingsMenuProps) => {
  const categoriesWithHandlers = categories
    .map((category) => {
      const visibleItems = category.items.filter((item) =>
        item.visibilityCondition ? item.visibilityCondition() : true,
      );

      return {
        ...category,
        items: visibleItems.map((item) => ({
          ...item,
          onClick: () => onSelectItem(item),
        })),
      };
    })
    .filter((category) => category.items.length > 0);

  const hasResults = categoriesWithHandlers.length > 0;

  return (
    <div
      className="flex overflow-hidden gap-6"
      style={{
        height: 'calc(100dvh - 150px)',
      }}
    >
      <div className="w-56 h-full pr-4 border-r border-white/10 shrink-0 flex flex-col">
        <div className="pb-3 mb-3 w-full">
          <Search placeholder="Search settings" onInput={onSearchQueryChange} />
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-none">
          {!hasResults && (
            <div className="px-3 text-xs text-gray-400">
              No settings match your search.
            </div>
          )}
          {categoriesWithHandlers.map((category, index) => (
            <div
              key={category.id}
              className={`mb-3 pb-3 ${
                index < categoriesWithHandlers.length - 1
                  ? 'border-b border-white/10'
                  : ''
              }`}
            >
              {category.title && <SectionHeader title={category.title} />}
              <div className="space-y-0.5">
                {category.items.map((item) => (
                  <SettingItem
                    key={item.id}
                    label={item.label}
                    icon={item.icon}
                    variant={item.variant}
                    isSelected={selectedItem?.id === item.id}
                    onClick={() => onSelectItem(item)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 min-w-0 overflow-y-auto pr-1">
        {!hasResults && (
          <div className="text-center py-12 text-gray-400">
            <div className="text-xl font-semibold mb-1">No matches found</div>
            <div className="text-sm">Try another search term.</div>
          </div>
        )}
        {hasResults && !selectedItem && (
          <div className="text-center py-12 text-gray-400">
            <div className="text-xl font-semibold">
              Select a setting to view
            </div>
          </div>
        )}
        {hasResults && selectedItem && <SettingsContent item={selectedItem} />}
      </div>
    </div>
  );
};

export default memo(DesktopSettingsMenu);
