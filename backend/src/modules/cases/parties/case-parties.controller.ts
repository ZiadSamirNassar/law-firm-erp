import { Body, Controller, Delete, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthUser, CurrentUser, JwtAuthGuard, RolesGuard } from '../../../common/index.js';
import { CasePartiesService } from './case-parties.service.js';
import { CaseClientDto, CaseOpponentDto, SyncPartiesDto } from './dto/index.js';

@Controller('cases/:caseId')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CasePartiesController {
  constructor(private readonly partiesService: CasePartiesService) {}

  /**
   * PUT /cases/:caseId/parties (any role). Replaces the sent party lists.
   *
   * @param caseId - Case ID.
   * @param dto - `{ clients?, opponents? }`.
   * @param user - Authenticated user.
   * @returns `{ message, case }`.
   * @throws BadRequestException - Party rules.
   * @throws NotFoundException - Case not found.
   */
  @Put('parties')
  sync(@Param('caseId', ParseIntPipe) caseId: number, @Body() dto: SyncPartiesDto, @CurrentUser() user: AuthUser) {
    return this.partiesService.sync(caseId, dto, user);
  }

  /**
   * POST /cases/:caseId/clients (any role).
   *
   * @param caseId - Case ID.
   * @param dto - Client party.
   * @param user - Authenticated user.
   * @returns `{ message, case }` (201).
   * @throws BadRequestException - Party rules.
   * @throws NotFoundException - Case not found.
   */
  @Post('clients')
  addClient(@Param('caseId', ParseIntPipe) caseId: number, @Body() dto: CaseClientDto, @CurrentUser() user: AuthUser) {
    return this.partiesService.addClient(caseId, dto, user);
  }

  /**
   * DELETE /cases/:caseId/clients/:partyId (any role). Soft delete.
   *
   * @param caseId - Case ID.
   * @param partyId - case_clients row ID.
   * @param user - Authenticated user.
   * @returns `{ message, case }`.
   * @throws BadRequestException - Last client.
   * @throws NotFoundException - Case or row not found.
   */
  @Delete('clients/:partyId')
  removeClient(
    @Param('caseId', ParseIntPipe) caseId: number,
    @Param('partyId', ParseIntPipe) partyId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.partiesService.removeClient(caseId, partyId, user);
  }

  /**
   * POST /cases/:caseId/opponents (any role).
   *
   * @param caseId - Case ID.
   * @param dto - Opponent.
   * @param user - Authenticated user.
   * @returns `{ message, case }` (201).
   * @throws NotFoundException - Case not found.
   */
  @Post('opponents')
  addOpponent(@Param('caseId', ParseIntPipe) caseId: number, @Body() dto: CaseOpponentDto, @CurrentUser() user: AuthUser) {
    return this.partiesService.addOpponent(caseId, dto, user);
  }

  /**
   * DELETE /cases/:caseId/opponents/:partyId (any role). Soft delete.
   *
   * @param caseId - Case ID.
   * @param partyId - case_opponents row ID.
   * @param user - Authenticated user.
   * @returns `{ message, case }`.
   * @throws NotFoundException - Case or row not found.
   */
  @Delete('opponents/:partyId')
  removeOpponent(
    @Param('caseId', ParseIntPipe) caseId: number,
    @Param('partyId', ParseIntPipe) partyId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.partiesService.removeOpponent(caseId, partyId, user);
  }
}
