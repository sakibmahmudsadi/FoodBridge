import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeliveryRecord } from '../delivery-records/entities/delivery-record.entity.js';
import { VolunteerRating } from './entities/volunteer-rating.entity.js';
import { DeliveryStatus } from '../common/delivery-status.enum.js';

// Delivery history, lifetime stats and badges for a volunteer.
@Injectable()
export class VolunteerStatsService {
  constructor(
    @InjectRepository(DeliveryRecord)
    private readonly deliveryRepository: Repository<DeliveryRecord>,
    @InjectRepository(VolunteerRating)
    private readonly ratingRepository: Repository<VolunteerRating>,
  ) {}

  async history(volunteerId: string) {
    const deliveries = await this.deliveryRepository.find({
      where: { reportedById: volunteerId },
      relations: { reservation: { donation: true } },
      order: { reportedAt: 'DESC' },
    });
    const ratings = await this.ratingRepository.find({ where: { volunteerId } });
    const starsByDelivery = new Map(ratings.map((r) => [r.deliveryRecordId, r.stars]));

    return deliveries.map((d) => ({
      id: d.id,
      donationTitle: d.reservation?.donation?.title,
      deliveredQuantity: d.deliveredQuantity,
      unit: d.reservation?.donation?.unit,
      recipientName: d.recipientName,
      status: d.status,
      proofPhotoPath: d.proofPhotoPath,
      reportedAt: d.reportedAt,
      confirmedAt: d.confirmedAt,
      stars: starsByDelivery.get(d.id) ?? null,
    }));
  }

  async stats(volunteerId: string) {
    const deliveries = await this.deliveryRepository.find({
      where: { reportedById: volunteerId },
      relations: { reservation: { donation: true }, assignment: true },
    });
    const confirmed = deliveries.filter((d) => d.status === DeliveryStatus.CONFIRMED);
    const ratings = await this.ratingRepository.find({ where: { volunteerId } });

    // Total quantity delivered, grouped by unit (kg, pieces, litres, ...)
    const quantityByUnit: Record<string, number> = {};
    for (const d of confirmed) {
      const unit = d.reservation?.donation?.unit ?? 'unknown';
      quantityByUnit[unit] = (quantityByUnit[unit] ?? 0) + Number(d.deliveredQuantity);
    }

    // Estimated hours: from assignment accepted to delivery reported.
    let estimatedHours = 0;
    for (const d of confirmed) {
      const acceptedAt = d.assignment?.acceptedAt;
      if (acceptedAt && d.reportedAt) {
        estimatedHours += (d.reportedAt.getTime() - acceptedAt.getTime()) / 3_600_000;
      }
    }

    const averageRating =
      ratings.length === 0
        ? null
        : Math.round((ratings.reduce((s, r) => s + r.stars, 0) / ratings.length) * 100) / 100;

    return {
      volunteerId,
      totalDeliveries: confirmed.length,
      totalReported: deliveries.length,
      quantityByUnit,
      estimatedHours: Math.round(estimatedHours * 10) / 10,
      averageRating,
      totalRatings: ratings.length,
      badges: this.badges(confirmed.length, averageRating, ratings.length),
    };
  }

  private badges(deliveries: number, averageRating: number | null, totalRatings: number) {
    const badges: string[] = [];
    if (deliveries >= 1) badges.push('First Delivery');
    if (deliveries >= 10) badges.push('10 Deliveries');
    if (deliveries >= 25) badges.push('25 Deliveries');
    if (deliveries >= 50) badges.push('50 Deliveries');
    if (deliveries >= 100) badges.push('100 Deliveries — Food Hero');
    if (averageRating !== null && averageRating >= 4.5 && totalRatings >= 5) {
      badges.push('Top Rated');
    }
    return badges;
  }
}
