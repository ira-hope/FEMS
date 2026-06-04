// class-validator check for inspection scheduledAt.
import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { validateScheduledAt } from './scheduled-at.util';

@ValidatorConstraint({ name: 'scheduledAt', async: false })
export class ScheduledAtConstraint implements ValidatorConstraintInterface {
  private lastMessage = 'Invalid scheduled date and time';

  validate(value: string, _args: ValidationArguments): boolean {
    if (value === undefined || value === null || value === '') {
      return true;
    }
    const message = validateScheduledAt(value);
    if (message) {
      this.lastMessage = message;
      return false;
    }
    return true;
  }

  defaultMessage(): string {
    return this.lastMessage;
  }
}
