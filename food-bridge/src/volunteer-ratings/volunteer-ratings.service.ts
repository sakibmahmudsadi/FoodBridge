import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VolunteerRating } from './entities/volunteer-rating.entity.js';
import { DeliveryRecord } from '../delivery-records/entities/delivery-record.entity.js';
import { DeliveryStatus } from '../common/delivery-status.enum.js';
import { RateDeliveryDto } from './dto/rate-delivery.dto.js';

@Injectable()
export class VolunteerRatingsService {
  constructor(
    @InjectRepository(VolunteerRating)
    private readonly ratingRepository: Repository<VolunteerRating>,
    @InjectRepository(DeliveryRecord)
    private readonly deliveryRepository: Repository<DeliveryRecord>,
  ) {}

  // NGO rates the volunteer after confirming the delivery. One rating per delivery.
  async rateDelivery(ngoId: string, deliveryId: string, dto: RateDeliveryDto) {
    const delivery = await this.deliveryRepository.findOne({
      where: { id: deliveryId },
      relations: { reservation: true },
    });
    if (!delivery) throw new NotFoundException('Delivery record not found');
    if (delivery.reservation.ngoId !== ngoId) {
      throw new ForbiddenException('This delivery is not for your NGO');
    }
    if (delivery.status !== DeliveryStatus.CONFIRMED) {
      throw new ConflictException('Only a confirmed delivery can be rated');
    }

    const existing = await this.ratingRepository.findOne({
      where: { deliveryRecordId: deliveryId },
    });
    if (existing) {
      throw new ConflictException('This delivery has already been rated');
    }

    const rating = this.ratingRepository.create({
      deliveryRecordId: deliveryId,
      volunteerId: delivery.reportedById,
      ngoId,
      stars: dto.stars,
      comment: dto.comment ?? null,
    });
    const saved = await this.ratingRepository.save(rating);
    return {
      id: saved.id,
      deliveryRecordId: saved.deliveryRecordId,
      volunteerId: saved.volunteerId,
      stars: saved.stars,
      comment: saved.comment,
      createdAt: saved.createdAt,
    };
  }

  // Average stars + rating list for one volunteer (NGO/admin view).
  async summaryForVolunteer(volunteerId: string) {
    const ratings = await this.ratingRepository.find({
      where: { volunteerId },
      order: { createdAt: 'DESC' },
    });
    const total = ratings.length;
    const average =
      total === 0
        ? null
        : Math.round((ratings.reduce((sum, r) => sum + r.stars, 0) / total) * 100) / 100;
    return {
      volunteerId,
      averageRating: average,
      totalRatings: total,
      ratings: ratings.map((r) => ({
        id: r.id,
        deliveryRecordId: r.deliveryRecordId,
        stars: r.stars,
        comment: r.comment,
        createdAt: r.createdAt,
      })),
    };
  }
}
