import { Attachment } from './models/attachment.model.js';
import { Attendance } from './models/attendance.model.js';
import { Client } from './models/client.model.js';
import { PoaClient } from './models/poa-client.model.js';
import { PowerOfAttorney } from './models/power-of-attorney.model.js';
import { TelegramLinkToken } from './models/telegram-link-token.model.js';
import { User } from './models/user.model.js';

import { AttachmentsRepository } from './repositories/attachments.repository.js';
import { AttendanceRepository } from './repositories/attendance.repository.js';
import { ClientsRepository } from './repositories/clients.repository.js';
import { PowerOfAttorneysRepository } from './repositories/power-of-attorneys.repository.js';
import { TelegramLinkTokensRepository } from './repositories/telegram-link-tokens.repository.js';
import { UsersRepository } from './repositories/users.repository.js';

export const MODELS = [User, Attendance, Client, Attachment, TelegramLinkToken, PowerOfAttorney, PoaClient];
export const REPOSITORIES = [
  UsersRepository,
  AttendanceRepository,
  ClientsRepository,
  AttachmentsRepository,
  TelegramLinkTokensRepository,
  PowerOfAttorneysRepository
];

export * from './models/attachment.model.js';
export * from './models/attendance.model.js';
export * from './models/client.model.js';
export * from './models/poa-client.model.js';
export * from './models/power-of-attorney.model.js';
export * from './models/user.model.js';
export * from './repositories/attachments.repository.js';
export * from './repositories/attendance.repository.js';
export * from './repositories/clients.repository.js';
export * from './repositories/power-of-attorneys.repository.js';
export * from './repositories/telegram-link-tokens.repository.js';
export * from './repositories/users.repository.js';
