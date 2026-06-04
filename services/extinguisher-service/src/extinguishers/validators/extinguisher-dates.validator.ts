// class-validator check for installation vs expiry dates.
import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { validateExtinguisherDateRules } from './extinguisher-date.util';

@ValidatorConstraint({ name: 'extinguisherDates', async: false })
export class ExtinguisherDatesConstraint implements ValidatorConstraintInterface {
  private lastMessage = 'Invalid extinguisher dates';

  // Runs when both installationDate and expiryDate are present on the DTO.
  validate(_value: string, args: ValidationArguments): boolean {
    const obj = args.object as { installationDate?: string; expiryDate?: string };
    if (!obj.installationDate || !obj.expiryDate) {
      return true;
    }
    const message = validateExtinguisherDateRules(
      obj.installationDate,
      obj.expiryDate,
    );
    if (message) {
      this.lastMessage = message;
      return false;
    }
    return true;
  }

  // Surfaces the last validateExtinguisherDateRules message to the client.
  defaultMessage(): string {
    return this.lastMessage;
  }
}
