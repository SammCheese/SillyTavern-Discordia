import { useCallback } from 'react';
import Button, {
  ButtonLook,
} from '../../../../../components/common/Button/Button';
import { SECTION_CARD_CLASS } from '../shared/shared';
import type { SettingsContentRenderer } from '../shared/types';

const AdminPanelSettingsContent: SettingsContentRenderer = ({ item }) => {
  const openNativeAdminPanel = useCallback(() => {
    document.getElementById('admin_button')?.click();
  }, []);

  return (
    <div className={SECTION_CARD_CLASS}>
      <div className="mb-4">
        <div className="text-xl font-gg-sans-bold">Admin Panel</div>
        {item.description && (
          <p className="text-sm text-gray-400 mt-0.5">{item.description}</p>
        )}
      </div>

      <div className="rounded bg-black/20 border border-white/10 p-4 flex flex-col gap-3 items-start">
        <p className="text-sm text-gray-300">
          Manage server users, permissions, and account backups using
          SillyTavern&apos;s admin dialog.
        </p>
        <Button
          look={ButtonLook.PRIMARY}
          label="Open Admin Panel"
          onClick={openNativeAdminPanel}
        />
      </div>
    </div>
  );
};

export default AdminPanelSettingsContent;
