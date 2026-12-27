import { useEffect } from 'react';
import { useContextMenu } from '../providers/contextMenuProvider';
import type { ContextMenuItem } from '../components/common/ContextMenuEntry/ContextMenuEntry';
import MessageEditingBridge from './MessageEditing';
import { useSettings } from '../providers/discordiaSettingsProvider';

import { deleteMessage, messageEdit } from '../st/script';
const allowedOriginalToolsTitle = [
  '[title]Translate message',
  '[title]Prompt',
  '[title]Narrate',
  '[title]Generate Image',
  //'[title]Embed file or image',
  '[title]Create Branch',
];

const MessageContextMenu = () => {
  const { showContextMenu } = useContextMenu();
  const { startEditing, isEditMode } = MessageEditingBridge();
  const { getSettings } = useSettings();

  const handleCopyMessage = (el: Element) => {
    const text = (el.querySelector('.mes_text') as HTMLElement | null)
      ?.innerText;
    if (typeof text !== 'string') return;
    navigator.clipboard.writeText(text).catch((err) => {
      dislog.error('Failed to copy text: ', err);
    });
  };

  const getOriginalTools = (messageEl: Element) => {
    const toolsElem = messageEl.querySelector('.extraMesButtons');
    if (!toolsElem) return null;

    const children = Array.from(toolsElem.children);
    if (children.length === 0) return null;

    const tools: ContextMenuItem[] = [];
    children.forEach((child) => {
      const oLabel =
        child.getAttribute('data-i18n') ||
        child.getAttribute('title') ||
        child.getAttribute('aria-label') ||
        '';

      if (!allowedOriginalToolsTitle.includes(oLabel)) return;

      const label = child.getAttribute('title') || oLabel || 'Unknown Tool';

      tools.push({
        label,
        onClick: () =>
          child.dispatchEvent(new MouseEvent('click', { bubbles: true })),
      });
    });

    return tools;
  };

  useEffect(() => {
    const chatContainer = document.getElementById('chat');
    if (!chatContainer) return;

    const handleRightClick = (event: MouseEvent) => {
      const messageEl = (event.target as HTMLElement).closest('.mes');

      if (!messageEl) return;

      const messageId = messageEl.getAttribute('mesid');
      if (!messageId) return;

      const isEditing = messageEl.querySelector('textarea#curEditTextarea');
      if (isEditing) return;

      const id = parseInt(messageId);
      //const isUser = messageEl.getAttribute('is_user');
      const isSystem = messageEl.getAttribute('is_system');

      event.preventDefault();
      event.stopPropagation();

      const originalTools = getOriginalTools(messageEl) ?? [];

      showContextMenu(event as unknown as React.MouseEvent, [
        {
          label: 'Edit Message',
          disabled: isSystem === 'true' || isEditMode,
          onClick: () => {
            if (getSettings().behavior.legacyEditing) {
              messageEdit(id);
            } else {
              startEditing({ id });
            }
          },
        },
        ...(originalTools.length > 0
          ? [{ label: '---', variant: 'separator' as const }, ...originalTools]
          : []),
        {
          label: '---',
          variant: 'separator',
        },
        {
          label: 'Copy Message',
          onClick: () => {
            handleCopyMessage(messageEl);
          },
        },
        {
          label: '---',
          variant: 'separator',
        },
        {
          label: 'Delete Message',
          variant: 'danger',
          onClick: () => {
            deleteMessage(id);
          },
        },
      ]);
    };

    chatContainer.addEventListener('contextmenu', handleRightClick);

    return () => {
      chatContainer.removeEventListener('contextmenu', handleRightClick);
    };
  }, [getSettings, isEditMode, showContextMenu, startEditing]);

  return null;
};

export default MessageContextMenu;
