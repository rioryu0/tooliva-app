import { supabase } from './supabase';

/** A title request. Anyone can send one; the team reviews it on the website. */
export async function sendRequest(input: { name: string; year: string; kind: 'movie' | 'tv'; email: string; notes: string }): Promise<void> {
  const yearNum = input.year.trim() ? Number(input.year.trim()) : null;
  if (yearNum !== null && (!Number.isInteger(yearNum) || yearNum < 1888 || yearNum > 2100)) throw new Error('Enter a valid year, or leave it blank.');
  const { error } = await supabase.from('requests').insert({
    title_name: input.name.trim(),
    release_year: yearNum,
    kind: input.kind,
    requester_email: input.email.trim() || null,
    notes: input.notes.trim() || null,
  });
  if (error) throw new Error("Couldn't send your request. Please try again.");
}

/** Feedback about the app. */
export async function sendFeedback(input: { category: string; message: string; contact: string }): Promise<void> {
  const { error } = await supabase.from('feedback').insert({
    category: input.category,
    message: input.message.trim(),
    contact: input.contact.trim() || null,
    source: 'app',
  });
  if (error) throw new Error("Couldn't send your feedback. Please try again.");
}
