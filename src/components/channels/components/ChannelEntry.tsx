import { memo, useCallback, useMemo } from 'react';
import { useChannelContextMenu } from '../hooks/ChannelContextMenu';
import GroupAvatar from '../../groupAvatar/GroupAvatar';
import { makeAvatar } from '../../../utils/utils';

const AUTO_CHAT_TIMESTAMP_RE =
  /^(.*?)\s*-\s*(\d{4}-\d{2}-\d{2})@(\d{2})h(\d{2})m\d{2}s.*$/;

const formatChatDisplay = (
  chat: Chat,
): { primary: string; secondary?: string } => {
  const rawName = (chat.chat_name || chat.file_id || '').trim();
  const charName = chat.char_name?.trim();
  const match = rawName.match(AUTO_CHAT_TIMESTAMP_RE);

  if (match) {
    const [, prefix, datePart, hour, minute] = match;
    const cleanPrefix = prefix?.trim();
    const formattedDate = `${datePart} · ${hour}:${minute}`;

    if (charName) {
      return {
        primary: charName,
        secondary: chat.date_short || formattedDate,
      };
    }

    return {
      primary: formattedDate,
      secondary: cleanPrefix || undefined,
    };
  }

  if (charName && charName !== rawName) {
    const meta = [charName, chat.date_short].filter(Boolean).join(' · ');
    return { primary: rawName || charName, secondary: meta };
  }

  return {
    primary: rawName || charName || 'Untitled Chat',
    secondary: chat.date_short || undefined,
  };
};

interface ChannelEntryProps {
  chat: Chat;
  isSelected: boolean;
  onClick?: (chat: Chat) => void;
}

const ChannelEntry = ({ chat, isSelected, onClick }: ChannelEntryProps) => {
  const { handleContextMenu } = useChannelContextMenu(chat);

  const handleClick = useCallback(() => {
    onClick?.(chat);
  }, [onClick, chat]);

  const avatar = useMemo(() => {
    return makeAvatar({ chat });
  }, [chat]);

  const { primary, secondary } = useMemo(() => formatChatDisplay(chat), [chat]);

  return (
    <li
      className={`border-none list-none relative mx-1 select-none cursor-pointer rounded-md hover:bg-lighter transition-colors touch-manipulation ${isSelected ? 'bg-lighter' : ''}`}
      id={`recent-chat-${chat.file_id}`}
      title={chat.file_id}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
    >
      <div className="items-stretch flex w-full box-border">
        <div
          style={{
            flex: '1 1 auto',
            paddingRight: '8px',
            paddingLeft: '8px',
          }}
          className="items-center flex gap-2 min-w-0 overflow-hidden w-full"
        >
          <div className="h-12 items-center flex rounded-sm min-w-0 w-full p-0">
            {chat.is_group ? (
              <div className="me-3 flex shrink-0 justify-center">
                <GroupAvatar
                  height={36}
                  width={36}
                  rounded={100}
                  groupId={chat?.group?.toString()}
                />
              </div>
            ) : (
              <img
                loading="lazy"
                style={{ flex: '0 0 auto' }}
                className="rounded-full h-9 w-9 object-cover flex me-3 justify-center"
                src={avatar}
              />
            )}

            <div className="min-w-0 flex-1 flex flex-col justify-center leading-tight">
              <div
                className={`truncate select-none text-base font-gg-sans-bold transition-colors ${
                  isSelected
                    ? 'text-white'
                    : 'text-gray-200 group-hover:text-white'
                }`}
              >
                {primary}
              </div>
              {secondary && (
                <div className="truncate select-none text-[13px] text-gray-400">
                  {secondary}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="items-center flex flex-row shrink-0 justify-end box-border ps-px-[16px]">
          <div
            className="self-center p-0 m-0 hidden me-2 pe-2.5"
            id="close-chat-button"
          >
            x
          </div>
        </div>
      </div>
    </li>
  );
};

export default memo(ChannelEntry);
