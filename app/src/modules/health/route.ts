import { FastifyInstance } from 'fastify';
import { checkDatabase } from './service';

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health/alive', async (_req, reply) => {
    return reply.send('OK');
  });

  app.get('/health/ready', async (_req, reply) => {
    try {
      await checkDatabase();
      return reply.send('OK');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'unknown error';
      return reply.code(500).send(`DB unavailable: ${msg}`);
    }
  });
}
