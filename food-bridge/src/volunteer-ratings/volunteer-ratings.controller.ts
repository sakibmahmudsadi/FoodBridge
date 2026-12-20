import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { VolunteerRatingsService } from './volunteer-ratings.service.js';
import { VolunteerStatsService } from './volunteer-stats.service.js';
import { RateDeliveryDto } from './dto/rate-delivery.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guards.js';
import { RolesGuard } from '../common/roles.guard.js';
import { Roles } from '../common/roles.decorator.js';
import { CurrentUser } from '../common/current-user.decorator.js';
import type { AuthUser } from '../common/current-user.decorator.js';
import { UserRole } from '../common/user-role.enum.js';

@ApiTags('Volunteer ratings, history & stats')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class VolunteerRatingsController {
  constructor(
    private readonly ratingsService: VolunteerRatingsService,
    private readonly statsService: VolunteerStatsService,
  ) {}

  // NGO rates a confirmed delivery (1-5 stars).
  @Post('delivery-records/:id/rating')
  @HttpCode(201)
  @Roles(UserRole.NGO)
  rate(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RateDeliveryDto,
  ) {
    return this.ratingsService.rateDelivery(user.userId, id, dto);
  }

  // Volunteer sees own delivery history.
  @Get('volunteers/me/history')
  @Roles(UserRole.VOLUNTEER)
  myHistory(@CurrentUser() user: AuthUser) {
    return this.statsService.history(user.userId);
  }

  // Volunteer sees own lifetime stats and badges.
  @Get('volunteers/me/stats')
  @Roles(UserRole.VOLUNTEER)
  myStats(@CurrentUser() user: AuthUser) {
    return this.statsService.stats(user.userId);
  }

  // NGO/admin sees a volunteer's rating summary before offering assignments.
  @Get('volunteers/:id/ratings')
  @Roles(UserRole.NGO, UserRole.ADMIN)
  ratings(@Param('id', ParseUUIDPipe) id: string) {
    return this.ratingsService.summaryForVolunteer(id);
  }

  // NGO/admin sees a volunteer's stats and badges.
  @Get('volunteers/:id/stats')
  @Roles(UserRole.NGO, UserRole.ADMIN)
  stats(@Param('id', ParseUUIDPipe) id: string) {
    return this.statsService.stats(id);
  }
}
