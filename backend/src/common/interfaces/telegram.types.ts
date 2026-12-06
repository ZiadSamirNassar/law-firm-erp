/** Minimal subset of Telegram Bot API types used by this module. */
export interface TelegramChat {
  id: number;
  type: 'private' | 'group' | 'supergroup' | 'channel';
}

export interface TelegramMessage {
  message_id: number;
  chat: TelegramChat;
  text?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
}

/** Optional send options accepted by the notification service. */
export interface TelegramSendOptions {
  parse_mode?: 'HTML' | 'MarkdownV2';
  disable_notification?: boolean;
}