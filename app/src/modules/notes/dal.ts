import { getPool } from '../../db/client';

export interface Note {
  id: number;
  title: string;
  content: string;
  created_at: Date;
}

export interface NoteSummary {
  id: number;
  title: string;
}

export async function findAllNotes(): Promise<NoteSummary[]> {
  const result = await getPool().query<NoteSummary>(
    'SELECT id, title FROM notes ORDER BY created_at DESC',
  );
  return result.rows;
}

export async function findNoteById(id: number): Promise<Note | null> {
  const result = await getPool().query<Note>(
    'SELECT id, title, content, created_at FROM notes WHERE id = $1',
    [id],
  );
  return result.rows[0] ?? null;
}

export async function insertNote(title: string, content: string): Promise<Note> {
  const result = await getPool().query<Note>(
    `INSERT INTO notes (title, content)
     VALUES ($1, $2)
     RETURNING id, title, content, created_at`,
    [title, content],
  );
  return result.rows[0];
}
