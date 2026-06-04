// TypeORM maintenance log record.
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('maintenance_logs')
export class MaintenanceLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'extinguisher_id', type: 'uuid' })
  extinguisherId: string;

  /** Staff user who performed the maintenance. */
  @Column({ name: 'inspector_id', type: 'uuid' })
  inspectorId: string;

  /** Optional link when maintenance follows a completed inspection. */
  @Column({ name: 'inspection_id', type: 'uuid', nullable: true })
  inspectionId: string | null;

  @Column({ name: 'action_taken', type: 'text' })
  actionTaken: string;

  @Column({ name: 'action_date', type: 'date' })
  actionDate: string;

  @Column({ name: 'conditions_noted', type: 'text' })
  conditionsNoted: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
