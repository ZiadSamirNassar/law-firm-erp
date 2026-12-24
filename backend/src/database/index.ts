import { Attachment } from './models/attachment.model.js';
import { Attendance } from './models/attendance.model.js';
import { CaseClient } from './models/case-client.model.js';
import { CaseFee } from './models/case-fee.model.js';
import { CaseOpponent } from './models/case-opponent.model.js';
import { CaseSession } from './models/case-session.model.js';
import { Case } from './models/case.model.js';
import { Client } from './models/client.model.js';
import { PoaClient } from './models/poa-client.model.js';
import { PowerOfAttorney } from './models/power-of-attorney.model.js';
import { TelegramLinkToken } from './models/telegram-link-token.model.js';
import { User } from './models/user.model.js';

import { AttachmentsRepository } from './repositories/attachments.repository.js';
import { AttendanceRepository } from './repositories/attendance.repository.js';
import { CaseClientsRepository } from './repositories/case-clients.repository.js';
import { CaseFeesRepository } from './repositories/case-fees.repository.js';
import { CaseOpponentsRepository } from './repositories/case-opponents.repository.js';
import { CaseSessionsRepository } from './repositories/case-sessions.repository.js';
import { CasesRepository } from './repositories/cases.repository.js';
import { ClientsRepository } from './repositories/clients.repository.js';
import { PowerOfAttorneysRepository } from './repositories/power-of-attorneys.repository.js';
import { TelegramLinkTokensRepository } from './repositories/telegram-link-tokens.repository.js';
import { UsersRepository } from './repositories/users.repository.js';

export const MODELS = [
  User,
  Attendance,
  Client,
  Attachment,
  TelegramLinkToken,
  PowerOfAttorney,
  PoaClient,
  Case,
  CaseClient,
  CaseOpponent,
  CaseSession,
  CaseFee,
];
export const REPOSITORIES = [
  UsersRepository,
  AttendanceRepository,
  ClientsRepository,
  AttachmentsRepository,
  TelegramLinkTokensRepository,
  PowerOfAttorneysRepository,
  CasesRepository,
  CaseClientsRepository,
  CaseOpponentsRepository,
  CaseSessionsRepository,
  CaseFeesRepository,
];

export * from './models/attachment.model.js';
export * from './models/case-client.model.js';
export * from './models/case-fee.model.js';
export * from './models/case-opponent.model.js';
export * from './models/case-session.model.js';
export * from './models/case.model.js';
export * from './models/client.model.js';
export * from './models/poa-client.model.js';
export * from './models/power-of-attorney.model.js';
export * from './models/user.model.js';
export * from './repositories/attachments.repository.js';
export * from './repositories/attendance.repository.js';
export * from './repositories/case-clients.repository.js';
export * from './repositories/case-fees.repository.js';
export * from './repositories/case-opponents.repository.js';
export * from './repositories/case-sessions.repository.js';
export * from './repositories/cases.repository.js';
export * from './repositories/clients.repository.js';
export * from './repositories/power-of-attorneys.repository.js';
export * from './repositories/telegram-link-tokens.repository.js';
export * from './repositories/users.repository.js';

