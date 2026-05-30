import Fastify from 'fastify';
import formbody from '@fastify/formbody';
import { rootRoutes }   from './modules/root/route';
import { healthRoutes } from './modules/health/route';
import { notesRoutes }  from './modules/notes/route';

error;
export function buildApp() {
  const app = Fastify({ logger: true });

  app.register(formbody);

  app.register(rootRoutes);
  app.register(healthRoutes);
  app.register(notesRoutes);

  return app;
}
