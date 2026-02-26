'use client';

import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';

type Note = {
  id: string;
  content: string;
  created_at: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL!;

export default function DashboardPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const fetchNotes = async () => {
    setError(null);
    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace('/');
        return;
      }

      const res = await fetch(`${API_BASE_URL}/notes`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to fetch notes');
      }

      const data = (await res.json()) as Note[];
      setNotes(data);
    } catch (err: any) {
      setError(err.message || 'Error loading notes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace('/');
        return;
      }

      const res = await fetch(`${API_BASE_URL}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ content: newNote.trim() })
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to create note');
      }

      setNewNote('');
      await fetchNotes();
    } catch (err: any) {
      setError(err.message || 'Error creating note');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace('/');
        return;
      }

      const res = await fetch(`${API_BASE_URL}/notes/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to delete note');
      }

      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err: any) {
      setError(err.message || 'Error deleting note');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/');
  };

  if (loading) {
    return <p className="text-slate-200 text-sm">Loading notes…</p>;
  }

  return (
    <main className="w-full max-w-2xl rounded-xl bg-slate-900/70 border border-slate-700 p-6 shadow-xl space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Your Notes</h1>
        <button
          onClick={handleLogout}
          className="text-xs text-slate-300 hover:text-white border border-slate-600 rounded px-2 py-1"
        >
          Log out
        </button>
      </header>

      <form onSubmit={handleAddNote} className="flex gap-2">
        <input
          type="text"
          placeholder="Write a note…"
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          className="flex-1 rounded-md bg-slate-800 border border-slate-600 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <button
          type="submit"
          className="rounded-md bg-sky-500 hover:bg-sky-400 px-4 py-2 text-sm font-medium"
        >
          Add
        </button>
      </form>

      {error && (
        <p className="text-xs text-red-400 bg-red-950/50 border border-red-800 rounded px-2 py-1">
          {error}
        </p>
      )}

      <section className="space-y-2 max-h-80 overflow-y-auto">
        {notes.length === 0 ? (
          <p className="text-sm text-slate-400">No notes yet.</p>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className="flex items-start justify-between gap-2 rounded-md bg-slate-800 border border-slate-700 px-3 py-2"
            >
              <div>
                <p className="text-sm">{note.content}</p>
                <p className="mt-1 text-[10px] text-slate-400">
                  {new Date(note.created_at).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => handleDelete(note.id)}
                className="text-[10px] text-red-400 hover:text-red-300 border border-red-500/50 rounded px-1 py-0.5"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </section>
    </main>
  );
}

