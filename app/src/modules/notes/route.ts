import { FastifyInstance, FastifyRequest } from 'fastify';
import fs from 'fs';
import path from 'path';
import { getAllNotes, getNoteById, createNote } from './service';

// ── Template helpers ──────────────────────────────────────────────────────────

const TMPL_DIR = path.join(__dirname, 'templates');

function render(file: string, vars: Record<string, string> = {}): string {
  let html = fs.readFileSync(path.join(TMPL_DIR, file), 'utf-8');
  for (const [key, val] of Object.entries(vars)) {
    html = html.split(`{{${key}}}`).join(val);
  }
  return html;
}

function wantsHtml(req: FastifyRequest): boolean {
  return (req.headers.accept ?? '').includes('text/html');
}

// ── Routes ────────────────────────────────────────────────────────────────────

export async function notesRoutes(app: FastifyInstance): Promise<void> {
  // GET /notes — list all notes
  app.get('/notes', async (req, reply) => {
    const notes = await getAllNotes();

    if (wantsHtml(req)) {
      const rows = notes
        .map((n) => `<tr><td>${n.id}</td><td>${n.title}</td></tr>`)
        .join('\n    ');
      return reply
        .type('text/html')
        .send(render('list.html', { rows }));
    }

    return reply.send(notes);
  });

  // POST /notes — create a note
  app.post<{ Body: { title?: string; content?: string } }>(
    '/notes',
    async (req, reply) => {
      const { title = '', content = '' } = req.body ?? {};

      let note;
      try {
        note = await createNote(title, content);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Bad request';
        return reply.code(400).send(msg);
      }

      if (wantsHtml(req)) {
        return reply
          .code(201)
          .type('text/html')
          .send(render('created.html', { id: String(note.id), title: note.title }));
      }

      return reply.code(201).send({ ...note, created_at: note.created_at.toISOString() });
    },
  );

  // GET /notes/:id — single note
  app.get<{ Params: { id: string } }>('/notes/:id', async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return reply.code(400).send('invalid id');
    }

    const note = await getNoteById(id);
    if (!note) return reply.code(404).send('Note not found');

    if (wantsHtml(req)) {
      return reply
        .type('text/html')
        .send(
          render('detail.html', {
            id:         String(note.id),
            title:      note.title,
            content:    note.content,
            created_at: note.created_at.toISOString(),
          }),
        );
    }

    return reply.send({ ...note, created_at: note.created_at.toISOString() });
  });
}
