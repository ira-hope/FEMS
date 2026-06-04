// DTO for POST /maintenance (inspector-submitted work record).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Validate,
} from 'class-validator';
import { MaintenanceActionDateConstraint } from '../validators/action-date.validator';

export class CreateMaintenanceDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  extinguisherId: string;

  @ApiProperty()
  @IsString()
  @MaxLength(2000)
  actionTaken: string;

  @ApiProperty({ example: '2026-06-03' })
  @IsDateString()
  @Validate(MaintenanceActionDateConstraint)
  actionDate: string;

  /** Observed condition of the unit at time of service. */
  @ApiProperty()
  @IsString()
  @MaxLength(2000)
  conditionsNoted: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  inspectionId?: string;
}
