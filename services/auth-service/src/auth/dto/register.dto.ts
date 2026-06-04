// DTO for POST /auth/register.
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@fems/shared';
import {
  IsEmail,
  IsIn,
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
    const obj = args?.object as RegisterDto;
    return obj?.password === obj?.confirmPassword;
  }

  defaultMessage() {
    return 'Password and confirm password must match';
  }
}

export class RegisterDto {
  @ApiProperty({ example: 'Jane' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Validate(PasswordsMatchConstraint)
  confirmPassword: string;

  @ApiProperty({
    enum: [UserRole.USER, UserRole.INSPECTOR],
    example: UserRole.USER,
    description: 'Account type. Administrator accounts cannot be created via registration.',
  })
  @IsIn([UserRole.USER, UserRole.INSPECTOR], {
    message: 'Role must be user or inspector',
  })
  role: UserRole.USER | UserRole.INSPECTOR;
}
