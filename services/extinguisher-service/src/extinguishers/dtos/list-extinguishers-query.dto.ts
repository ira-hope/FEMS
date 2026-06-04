// Query params for listing extinguishers.
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@fems/shared';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { ExtinguisherStatus } from '../entities/extinguisher-status.enum';
import { ExtinguisherType } from '../entities/extinguisher-type.enum';

/** Normalized filter shape passed from query DTO to repository. */
export interface ExtinguisherFilterOptions {
  status?: ExtinguisherStatus;
  type?: ExtinguisherType;
  assignedUserId?: string;
  expiryFrom?: string;
  expiryTo?: string;
  search?: string;
  unassigned?: boolean;
}

export class ListExtinguishersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ExtinguisherStatus })
  @IsOptional()
  @IsEnum(ExtinguisherStatus)
  status?: ExtinguisherStatus;

  @ApiPropertyOptional({ enum: ExtinguisherType })
  @IsOptional()
  @IsEnum(ExtinguisherType)
  type?: ExtinguisherType;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  assignedUserId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiryFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiryTo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  /** When true, only units with no assignedUserId. */
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  unassigned?: boolean;
}
