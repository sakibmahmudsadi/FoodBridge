import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { DeliveryRecord } from '../../delivery-records/entities/delivery-record.entity.js';
import { VolunteerProfile } from '../../volunteer-profile/entities/volunteer-profile.entity.js';
import { NgoProfile } from '../../ngo-profile/entities/ngo-profile.entity.js';

// One rating per confirmed delivery, given by the receiving NGO.
@Entity('volunteer_ratings')
@Check('ck_volunteer_ratings_stars', 'stars >= 1 AND stars <= 5')
export class VolunteerRating {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'delivery_record_id', unique: true })
  deliveryRecordId: string;

  @OneToOne(() => DeliveryRecord, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'delivery_record_id' })
  deliveryRecord: DeliveryRecord;

  @Column('uuid', { name: 'volunteer_id' })
  volunteerId: string;

  @ManyToOne(() => VolunteerProfile, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'volunteer_id' })
  volunteer: VolunteerProfile;

  @Column('uuid', { name: 'ngo_id' })
  ngoId: string;

  @ManyToOne(() => NgoProfile, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ngo_id' })
  ngo: NgoProfile;

  @Column({ type: 'int' })
  stars: number;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
