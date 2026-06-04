// class-validator check for maintenance actionDate.
import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { validateMaintenanceActionDate } from './action-date.util';

@ValidatorConstraint({ name: 'maintenanceActionDate', async: false })
export class MaintenanceActionDateConstraint implements ValidatorConstraintInterface {
  private lastMessage = 'Invalid action date';

  validate(value: string, _args: ValidationArguments): boolean {
    if (value === undefined || value === null || value === '') {
      return true;
    }
    const message = validateMaintenanceActionDate(value);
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
