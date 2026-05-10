import { getAllNotes, getNoteById, createNote } from '../src/modules/notes/service';
import { findAllNotes, findNoteById, insertNote } from '../src/modules/notes/dal';

jest.mock('../src/modules/notes/dal');

const mockFindAllNotes = findAllNotes as jest.MockedFunction<typeof findAllNotes>;
const mockFindNoteById = findNoteById as jest.MockedFunction<typeof findNoteById>;
const mockInsertNote   = insertNote   as jest.MockedFunction<typeof insertNote>;

const FIXED_DATE = new Date('2024-01-01T00:00:00Z');

describe('Notes Service', () => {
  beforeEach(() => jest.clearAllMocks());

  // ── getAllNotes ─────────────────────────────────────────────────────────────

  describe('getAllNotes', () => {
    it('delegates to DAL and returns the result', async () => {
      const list = [{ id: 1, title: 'First' }, { id: 2, title: 'Second' }];
      mockFindAllNotes.mockResolvedValue(list);

      const result = await getAllNotes();

      expect(result).toEqual(list);
      expect(mockFindAllNotes).toHaveBeenCalledTimes(1);
    });

    it('returns an empty array when there are no notes', async () => {
      mockFindAllNotes.mockResolvedValue([]);
      expect(await getAllNotes()).toEqual([]);
    });
  });

  // ── getNoteById ─────────────────────────────────────────────────────────────

  describe('getNoteById', () => {
    it('returns the note when found', async () => {
      const note = { id: 5, title: 'T', content: 'C', created_at: FIXED_DATE };
      mockFindNoteById.mockResolvedValue(note);

      const result = await getNoteById(5);

      expect(result).toEqual(note);
      expect(mockFindNoteById).toHaveBeenCalledWith(5);
    });

    it('returns null when the note does not exist', async () => {
      mockFindNoteById.mockResolvedValue(null);
      expect(await getNoteById(999)).toBeNull();
    });
  });

  // ── createNote ──────────────────────────────────────────────────────────────

  describe('createNote', () => {
    it('creates a note and returns it', async () => {
      const note = { id: 1, title: 'Title', content: 'Content', created_at: FIXED_DATE };
      mockInsertNote.mockResolvedValue(note);

      const result = await createNote('Title', 'Content');

      expect(result).toEqual(note);
      expect(mockInsertNote).toHaveBeenCalledWith('Title', 'Content');
    });

    it('trims whitespace from title and content before inserting', async () => {
      const note = { id: 2, title: 'Hello', content: 'World', created_at: FIXED_DATE };
      mockInsertNote.mockResolvedValue(note);

      await createNote('  Hello  ', '  World  ');

      expect(mockInsertNote).toHaveBeenCalledWith('Hello', 'World');
    });

    it('throws when title is an empty string', async () => {
      await expect(createNote('', 'Content')).rejects.toThrow('title is required');
      expect(mockInsertNote).not.toHaveBeenCalled();
    });

    it('throws when title is whitespace only', async () => {
      await expect(createNote('   ', 'Content')).rejects.toThrow('title is required');
    });

    it('throws when content is an empty string', async () => {
      await expect(createNote('Title', '')).rejects.toThrow('content is required');
      expect(mockInsertNote).not.toHaveBeenCalled();
    });

    it('throws when content is whitespace only', async () => {
      await expect(createNote('Title', '   ')).rejects.toThrow('content is required');
    });
  });
});
