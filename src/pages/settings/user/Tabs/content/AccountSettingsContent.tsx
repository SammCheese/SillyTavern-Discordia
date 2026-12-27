import { useCallback } from 'react';
import Button, {
  ButtonLook,
} from '../../../../../components/common/Button/Button';
import { usePersona } from '../../../../../providers/contentProviders/personaProvider';
import { getThumbnailUrl } from '../../../../../st/script';
import { SECTION_CARD_CLASS } from '../shared/shared';
import type { SettingsContentRenderer } from '../shared/types';

import { isAdmin, userModule } from '../../../../../st/user';

const AccountSettingsContent: SettingsContentRenderer = ({ item }) => {
  const { currentPersona } = usePersona();
  const currentUser = userModule.currentUser;
  const accountsEnabled = Boolean(userModule.accountsEnabled);

  const avatarSrc =
    currentUser?.avatar ||
    currentPersona?.avatarURL ||
    getThumbnailUrl('persona', 'user-default.png');

  const displayName =
    currentUser?.name ||
    currentPersona?.name ||
    SillyTavern.getContext().name1 ||
    'User';

  const openNativeAccountDialog = useCallback(() => {
    const accountBtn = document.getElementById('account_button');
    accountBtn?.click();
  }, []);

  const openNativeAdminDialog = useCallback(() => {
    const adminBtn = document.getElementById('admin_button');
    adminBtn?.click();
  }, []);

  return (
    <div className={SECTION_CARD_CLASS}>
      <div className="mb-4">
        <div className="text-xl font-gg-sans-bold">Account</div>
        {item.description && (
          <p className="text-sm text-gray-400 mt-0.5">{item.description}</p>
        )}
      </div>

      <div className="rounded bg-black/20 border border-white/10 p-4 flex flex-col gap-5">
        <div className="flex flex-row items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-white/10 overflow-hidden shrink-0 ring-2 ring-white/10">
            <img
              src={avatarSrc}
              loading="lazy"
              alt={displayName}
              className="w-full h-full rounded-full object-cover"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="text-lg font-gg-sans-bold truncate">
                {displayName}
              </div>
              {accountsEnabled && (
                <span className="bg-blurple/80 text-white text-xs font-medium rounded-md px-2 py-0.5">
                  {isAdmin() ? 'Admin' : 'User'}
                </span>
              )}
            </div>
            {currentUser?.handle ? (
              <div className="text-sm text-gray-400 truncate">
                @{currentUser.handle}
              </div>
            ) : (
              <div className="text-xs text-gray-400">Single-user mode</div>
            )}
          </div>
        </div>

        <div className="border-t border-white/10 pt-4">
          {accountsEnabled ? (
            <div className="flex flex-wrap gap-2">
              <Button
                look={ButtonLook.PRIMARY}
                label="Manage Account"
                onClick={openNativeAccountDialog}
              />
              {isAdmin() && (
                <Button
                  look={ButtonLook.SECONDARY}
                  label="Admin Panel"
                  onClick={openNativeAdminDialog}
                />
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-400">
              Multi-user accounts are disabled on this server. Password,
              snapshot, and account backup actions are only available when user
              accounts are enabled.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccountSettingsContent;
