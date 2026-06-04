// Extinguisher service entry — Nest bootstrap on port 3003.
import { bootstrapService } from '@fems/shared';
import { AppModule } from './app.module';

// Shared bootstrap: global prefix /api, Swagger, validation pipe.
bootstrapService({
  appModule: AppModule,
  serviceName: 'Extinguisher Service',
  defaultPort: 3003,
});
