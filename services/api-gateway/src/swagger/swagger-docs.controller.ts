// Serves merged OpenAPI JSON for Swagger UI.
import { Controller, Get } from '@nestjs/common';
import { SwaggerDocsService } from './swagger-docs.service';

@Controller()
/** Exposes merged OpenAPI JSON; UI is mounted in main.ts. */
export class SwaggerDocsController {
  constructor(private readonly swaggerDocs: SwaggerDocsService) {}

  // Cached merged spec consumed by Swagger UI.
  @Get('api/docs-json')
  getOpenApiJson() {
    return this.swaggerDocs.getSpec();
  }
}
