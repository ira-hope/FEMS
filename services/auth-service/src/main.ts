// Auth service entry — Nest bootstrap on port 3001.
import { bootstrapService } from '@fems/shared';
import { AppModule } from './app.module';

bootstrapService({
  appModule: AppModule,
  serviceName: 'FEMS Auth Service',
  defaultPort: 3001,
});
