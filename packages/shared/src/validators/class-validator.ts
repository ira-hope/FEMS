// class-validator decorators for Rwanda phone and Gmail email.

import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
  ValidationOptions,
} from 'class-validator';
import { GMAIL_EMAIL_MESSAGE, isGmailAddress } from './gmail-email';
import { RWANDA_PHONE_MESSAGE, isValidRwandaPhone } from './rwanda-phone';

// class-validator constraint for Rwanda phone format.
@ValidatorConstraint({ name: 'isRwandaPhone', async: false })
export class IsRwandaPhoneConstraint implements ValidatorConstraintInterface {
  validate(value: string) {
    return typeof value === 'string' && isValidRwandaPhone(value);
  }

  defaultMessage() {
    return RWANDA_PHONE_MESSAGE;
  }
}

// class-validator constraint for @gmail.com addresses.
@ValidatorConstraint({ name: 'isGmailEmail', async: false })
export class IsGmailEmailConstraint implements ValidatorConstraintInterface {
  validate(value: string) {
    return typeof value === 'string' && isGmailAddress(value);
  }

  defaultMessage() {
    return GMAIL_EMAIL_MESSAGE;
  }
}

// Property decorator: @IsRwandaPhone()
export function IsRwandaPhone(validationOptions?: ValidationOptions) {
  return function register(object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsRwandaPhoneConstraint,
    });
  };
}

// Property decorator: @IsGmailEmail()
export function IsGmailEmail(validationOptions?: ValidationOptions) {
  return function register(object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsGmailEmailConstraint,
    });
  };
}
