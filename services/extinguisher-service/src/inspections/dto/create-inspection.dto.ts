// DTO for POST /inspections.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Validate,
} from 'class-validator';
import { ScheduledAtConstraint } from '../validators/scheduled-at.validator';

export class CreateInspectionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  extinguisherId: string;

  @ApiProperty({ example: '2026-06-15T10:00:00.000Z' })
  @IsDateString()
  @Validate(ScheduledAtConstraint)
  scheduledAt: string;

  /** Inspector notified and solely responsible for this visit. */
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  assignedInspectorId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

/** Reschedule or reassign while status remains SCHEDULED. */
export class UpdateInspectionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  @Validate(ScheduledAtConstraint)
  scheduledAt?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  assignedInspectorId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
