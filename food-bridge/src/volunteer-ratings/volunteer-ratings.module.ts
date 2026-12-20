import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VolunteerRating } from './entities/volunteer-rating.entity.js';
import { DeliveryRecord } from '../delivery-records/entities/delivery-record.entity.js';
import { VolunteerRatingsService } from './volunteer-ratings.service.js';
import { VolunteerStatsService } from './volunteer-stats.service.js';
import { VolunteerRatingsController } from './volunteer-ratings.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([VolunteerRating, DeliveryRecord])],
  controllers: [VolunteerRatingsController],
  providers: [VolunteerRatingsService, VolunteerStatsService],
})
export class VolunteerRatingsModule {}
