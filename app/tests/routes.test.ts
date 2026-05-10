import { buildApp } from '../src/app';
import * as notesDal    from '../src/modules/notes/dal';
import * as healthSvc   from '../src/modules/health/service';

// ── Module mocks ────────────────────────────────────────────────────────────
jest.mock('../src/modules/notes/dal');
jest.mock('../src/modules/health/service');

const mockFindAllNotes  = notesDal.findAllNotes   as jest.MockedFunction<typeof notesDal.findAllNotes>;
const mockFindNoteById  = notesDal.findNoteById   as jest.MockedFunction<typeof notesDal.findNoteById>;
const mockInsertNote    = notesDal.insertNote      as jest.MockedFunction<typeof notesDal.insertNote>;
const mockCheckDatabase = healthSvc.checkDatabase as jest.MockedFunction<typeof healthSvc.checkDatabase>;

const FIXED_DATE = new Date('2024-06-01T12:00:00Z');

// ── Test suite ───────────────────────────────────────────────────────────────

describe('HTTP Routes', () => {
  const app = buildApp();

  beforeEach(() => jest.clearAllMocks());
  afterAll(() => app.close());

  // ── Root ──────────────────────────────────────────────────────────────────

  describe('GET /', () => {
    it('returns 200 with HTML content', async () => {
      const res = await app.inject({ method: 'GET', url: '/' });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toMatch(/text\/html/);
    });
  });

  // ── Health ────────────────────────────────────────────────────────────────

  describe('GET /health/alive', () => {
    it('returns 200 OK unconditionally', async () => {
      const res = await app.inject({ method: 'GET', url: '/health/alive' });
      expect(res.statusCode).toBe(200);
      expect(res.body).toBe('OK');
    });
  });

  describe('GET /health/ready', () => {
    it('returns 200 when database is reachable', async () => {
      mockCheckDatabase.mockResolvedValue(undefined);
      const res = await app.inject({ method: 'GET', url: '/health/ready' });
      expect(res.statusCode).toBe(200);
      expect(res.body).toBe('OK');
    });

    it('returns 500 when database is unavailable', async () => {
      mockCheckDatabase.mockRejectedValue(new Error('connection refused'));
      const res = await app.inject({ method: 'GET', url: '/health/ready' });
      expect(res.statusCode).toBe(500);
      expect(res.body).toContain('DB unavailable');
      expect(res.body).toContain('connection refused');
    });

    it('returns 500 with generic message for non-Error throws', async () => {
      mockCheckDatabase.mockRejectedValue('oops');
      const res = await app.inject({ method: 'GET', url: '/health/ready' });
      expect(res.statusCode).toBe(500);
      expect(res.body).toContain('unknown error');
    });
  });

  // ── GET /notes ────────────────────────────────────────────────────────────

  describe('GET /notes', () => {
    it('returns JSON array of notes', async () => {
      mockFindAllNotes.mockResolvedValue([{ id: 1, title: 'Alpha' }]);
      const res = await app.inject({ method: 'GET', url: '/notes' });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual([{ id: 1, title: 'Alpha' }]);
    });

    it('returns an empty JSON array when no notes exist', async () => {
      mockFindAllNotes.mockResolvedValue([]);
      const res = await app.inject({ method: 'GET', url: '/notes' });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual([]);
    });

    it('returns HTML when client sends Accept: text/html', async () => {
      mockFindAllNotes.mockResolvedValue([{ id: 2, title: 'Beta' }]);
      const res = await app.inject({
        method: 'GET',
        url: '/notes',
        headers: { accept: 'text/html' },
      });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toMatch(/text\/html/);
      expect(res.body).toContain('Beta');
    });
  });

  // ── POST /notes ───────────────────────────────────────────────────────────

  describe('POST /notes', () => {
    it('creates a note and returns 201 JSON', async () => {
      const note = { id: 10, title: 'My Note', content: 'Body text', created_at: FIXED_DATE };
      mockInsertNote.mockResolvedValue(note);

      const res = await app.inject({
        method: 'POST',
        url: '/notes',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        payload: 'title=My+Note&content=Body+text',
      });

      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.id).toBe(10);
      expect(body.title).toBe('My Note');
    });

    it('returns 201 HTML when client sends Accept: text/html', async () => {
      const note = { id: 11, title: 'HTML Note', content: 'Content', created_at: FIXED_DATE };
      mockInsertNote.mockResolvedValue(note);

      const res = await app.inject({
        method: 'POST',
        url: '/notes',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          accept: 'text/html',
        },
        payload: 'title=HTML+Note&content=Content',
      });

      expect(res.statusCode).toBe(201);
      expect(res.headers['content-type']).toMatch(/text\/html/);
      expect(res.body).toContain('11');
    });

    it('returns 400 when title is empty', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/notes',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        payload: 'title=&content=Some+content',
      });
      expect(res.statusCode).toBe(400);
    });

    it('returns 400 when content is empty', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/notes',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        payload: 'title=Some+title&content=',
      });
      expect(res.statusCode).toBe(400);
    });

    it('returns 400 when both fields are missing', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/notes',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        payload: '',
      });
      expect(res.statusCode).toBe(400);
    });
  });

  // ── GET /notes/:id ────────────────────────────────────────────────────────

  describe('GET /notes/:id', () => {
    it('returns the note as JSON', async () => {
      const note = { id: 7, title: 'Found', content: 'Here', created_at: FIXED_DATE };
      mockFindNoteById.mockResolvedValue(note);

      const res = await app.inject({ method: 'GET', url: '/notes/7' });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.id).toBe(7);
      expect(body.created_at).toBe(FIXED_DATE.toISOString());
    });

    it('returns HTML when client sends Accept: text/html', async () => {
      const note = { id: 8, title: 'HTML', content: 'Page', created_at: FIXED_DATE };
      mockFindNoteById.mockResolvedValue(note);

      const res = await app.inject({
        method: 'GET',
        url: '/notes/8',
        headers: { accept: 'text/html' },
      });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toMatch(/text\/html/);
    });

    it('returns 404 when note does not exist', async () => {
      mockFindNoteById.mockResolvedValue(null);
      const res = await app.inject({ method: 'GET', url: '/notes/9999' });
      expect(res.statusCode).toBe(404);
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await app.inject({ method: 'GET', url: '/notes/abc' });
      expect(res.statusCode).toBe(400);
    });

    it('returns 400 for id = 0', async () => {
      const res = await app.inject({ method: 'GET', url: '/notes/0' });
      expect(res.statusCode).toBe(400);
    });

    it('returns 400 for a negative id', async () => {
      const res = await app.inject({ method: 'GET', url: '/notes/-1' });
      expect(res.statusCode).toBe(400);
    });
  });
});
