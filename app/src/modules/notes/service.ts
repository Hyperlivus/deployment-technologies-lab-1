import { findAllNotes, findNoteById, insertNote } from './dal';
import type { Note, NoteSummary } from './dal';

export async function getAllNotes(): Promise<NoteSummary[]> {
  return findAllNotes();
}

export async function getNoteById(id: number): Promise<Note | null> {
  return findNoteById(id);
}

export async function createNote(title: string, content: string): Promise<Note> {
  const t = title.trim();
  const c = content.trim();
  if (!t) throw new Error('title is required');
  if (!c) throw new Error('content is required');
  return insertNote(t, c);
}
