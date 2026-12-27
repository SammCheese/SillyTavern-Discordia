import { DISCORDIA_EVENTS } from '../events/eventTypes';
import { eventSource } from '../st/script';

export const toggleSidebar = () => {
  eventSource.emit(DISCORDIA_EVENTS.TOGGLE_SIDEBAR);
};
