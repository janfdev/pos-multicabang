import { describe, it, expect, afterEach } from 'bun:test';
import app from '../src/server/app';

describe('OpenAPI / Swagger Documentation Security Gate', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalEnableSwagger = process.env.ENABLE_SWAGGER;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    if (originalEnableSwagger === undefined) {
      delete process.env.ENABLE_SWAGGER;
    } else {
      process.env.ENABLE_SWAGGER = originalEnableSwagger;
    }
  });

  it('should return 404 Not Found in production when ENABLE_SWAGGER is not enabled', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ENABLE_SWAGGER;

    const specRes = await app.request('/api/openapi.json');
    expect(specRes.status).toBe(404);

    const docsRes = await app.request('/api/docs');
    expect(docsRes.status).toBe(404);
  });

  it('should return 404 Not Found when ENABLE_SWAGGER=false', async () => {
    process.env.NODE_ENV = 'development';
    process.env.ENABLE_SWAGGER = 'false';

    const docsRes = await app.request('/api/docs');
    expect(docsRes.status).toBe(404);
  });

  it('should serve OpenAPI 3.0.3 JSON and Swagger UI HTML when ENABLE_SWAGGER=true', async () => {
    process.env.NODE_ENV = 'production';
    process.env.ENABLE_SWAGGER = 'true';

    const specRes = await app.request('/api/openapi.json');
    expect(specRes.status).toBe(200);
    const spec = await specRes.json();
    expect(spec.openapi).toBe('3.0.3');
    expect(spec.paths['/api/pos/checkout']).toBeDefined();
    expect(spec.paths['/api/online-orders']).toBeDefined();

    const docsRes = await app.request('/api/docs');
    expect(docsRes.status).toBe(200);
    const html = await docsRes.text();
    expect(html).toContain('swagger-ui');
    expect(html).toContain('/api/openapi.json');
  });
});
