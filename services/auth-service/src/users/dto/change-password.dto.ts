// DTO for PATCH /users/me/password.
import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  MaxLength,
  MinLength,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'passwordsMatch', async: false })
class PasswordsMatchConstraint implements ValidatorConstraintInterface {
  validate(_: unknown, args?: ValidationArguments) {
    const obj = args?.object as ChangePasswordDto;
    return obj?.newPassword === obj?.confirmPassword;
  }

  defaultMessage() {
    return 'New password and confirm password must match';
  }
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  currentPassword: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Validate(PasswordsMatchConstraint)
  confirmPassword: string;
}
