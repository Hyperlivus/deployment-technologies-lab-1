import { FastifyInstance } from 'fastify';
import fs from 'fs';
import path from 'path';

const INDEX_HTML = path.join(__dirname, 'templates', 'index.html');

export async function rootRoutes(app: FastifyInstance): Promise<void> {
  app.get('/', async (_req, reply) => {
    return reply
      .type('text/html')
      .send(fs.readFileSync(INDEX_HTML, 'utf-8'));
  });
}
