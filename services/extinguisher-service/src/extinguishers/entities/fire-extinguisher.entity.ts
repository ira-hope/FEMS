// TypeORM fire extinguisher record.
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ExtinguisherSize } from './extinguisher-size.enum';
import { ExtinguisherStatus } from './extinguisher-status.enum';
import { ExtinguisherType } from './extinguisher-type.enum';

@Entity('fire_extinguishers')
export class FireExtinguisher {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'serial_number', length: 100, unique: true })
  serialNumber: string;

  @Column({ length: 200 })
  location: string;

  @Column({ type: 'enum', enum: ExtinguisherType })
  type: ExtinguisherType;

  @Column({ type: 'enum', enum: ExtinguisherSize })
  size: ExtinguisherSize;

  @Column({ name: 'installation_date', type: 'date' })
  installationDate: string;

  /** Drives ACTIVE / EXPIRING_SOON / EXPIRED via computeExtinguisherStatus. */
  @Column({ name: 'expiry_date', type: 'date' })
  expiryDate: string;

  @Column({
    type: 'enum',
    enum: ExtinguisherStatus,
    default: ExtinguisherStatus.ACTIVE,
  })
  status: ExtinguisherStatus;

  /** End-user who may view this unit via GET /extinguishers/mine. */
  @Column({ name: 'assigned_user_id', type: 'uuid', nullable: true })
  assignedUserId: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
