// DTOs for create, update, and assign extinguisher.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Validate,
} from 'class-validator';
import { ExtinguisherSize } from '../entities/extinguisher-size.enum';
import { ExtinguisherStatus } from '../entities/extinguisher-status.enum';
import { ExtinguisherType } from '../entities/extinguisher-type.enum';
import { ExtinguisherDatesConstraint } from '../validators/extinguisher-dates.validator';

/** Required fields for POST /extinguishers; status is computed server-side. */
export class CreateExtinguisherDto {
  @ApiProperty({ example: 'FE-2024-001234' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  serialNumber: string;

  @ApiProperty({ example: 'Building A - Floor 2' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  location: string;

  @ApiProperty({ enum: ExtinguisherType })
  @IsEnum(ExtinguisherType)
  type: ExtinguisherType;

  @ApiProperty({ enum: ExtinguisherSize })
  @IsEnum(ExtinguisherSize)
  size: ExtinguisherSize;

  @ApiProperty({ example: '2024-01-15' })
  @IsDateString()
  @Validate(ExtinguisherDatesConstraint)
  installationDate: string;

  @ApiProperty({ example: '2026-01-15' })
  @IsDateString()
  @Validate(ExtinguisherDatesConstraint)
  expiryDate: string;
}

export class AssignUserDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  userId: string;
}

/** Partial update; status may be set manually (e.g. OUT_OF_SERVICE). */
export class UpdateExtinguisherDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  serialNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional({ enum: ExtinguisherType })
  @IsOptional()
  @IsEnum(ExtinguisherType)
  type?: ExtinguisherType;

  @ApiPropertyOptional({ enum: ExtinguisherSize })
  @IsOptional()
  @IsEnum(ExtinguisherSize)
  size?: ExtinguisherSize;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  @Validate(ExtinguisherDatesConstraint)
  installationDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  @Validate(ExtinguisherDatesConstraint)
  expiryDate?: string;

  @ApiPropertyOptional({ enum: ExtinguisherStatus })
  @IsOptional()
  @IsEnum(ExtinguisherStatus)
  status?: ExtinguisherStatus;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  assignedUserId?: string | null;
}
