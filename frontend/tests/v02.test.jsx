import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { api, documentBlob } from '../src/api.js';
import Observations from '../src/components/Observations.jsx';
import Documents from '../src/components/Documents.jsx';
import Statistics from '../src/components/Statistics.jsx';
import Summary from '../src/components/Summary.jsx';

vi.mock('../src/api.js', () => ({ api: vi.fn(), documentBlob: vi.fn() }));
const parent = { id: 1, role: 'parent' };
const teacher = { id: 2, role: 'specialist' };
const entry = { id: 3, observedOn: '2026-11-30', text: 'Read a story.', editedAt: null, author: { id: 2, displayName: 'Teacher' } };
beforeEach(() => { api.mockReset(); documentBlob.mockReset(); });
afterEach(() => vi.restoreAllMocks());

test('specialist adds and edits an observation; only own entries have edit controls', async () => {
  api.mockResolvedValueOnce({ observations: [entry, { ...entry, id: 4, author: { id: 5, displayName: 'Other specialist' } }] });
  render(<Observations childId={1} user={teacher} />);
  await screen.findAllByText('Read a story.');
  expect(screen.getAllByRole('button', { name: 'Edit observation' })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Edit observation' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cancel editing' }));
  fireEvent.change(screen.getByLabelText('Observation text'), { target: { value: 'New synthetic observation' } });
  api.mockResolvedValueOnce({ observation: { ...entry, id: 8, text: 'New synthetic observation' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add observation' }));
  await screen.findByText('New synthetic observation');
  fireEvent.click(within(screen.getAllByTestId('observation')[0]).getByRole('button', { name: 'Edit observation' }));
  fireEvent.change(screen.getByLabelText('Observation text'), { target: { value: 'Updated synthetic observation' } });
  api.mockResolvedValueOnce({ observation: { ...entry, id: 8, text: 'Updated synthetic observation', editedAt: '2026-12-01T12:00:00Z' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(await screen.findByText('Edited')).toBeInTheDocument();
  expect(screen.getByText('Updated synthetic observation')).toBeInTheDocument();
});

test('a parent can read observations and cannot add or edit; load errors are visible', async () => {
  api.mockResolvedValueOnce({ observations: [entry] });
  const { unmount } = render(<Observations childId={1} user={parent} />);
  await screen.findByText('Read a story.');
  expect(screen.queryByRole('button', { name: /observation/ })).not.toBeInTheDocument();
  unmount();
  api.mockRejectedValueOnce(new Error('Access denied'));
  render(<Observations childId={2} user={parent} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Access denied');
});

test('observation save errors remain visible with the unsaved form text', async () => {
  api.mockResolvedValueOnce({ observations: [] }).mockRejectedValueOnce(new Error('Please try again'));
  render(<Observations childId={1} user={teacher} />);
  await screen.findByText('No observations yet.');
  fireEvent.change(screen.getByLabelText('Observation date'), { target: { value: '2026-11-30' } });
  fireEvent.change(screen.getByLabelText('Observation text'), { target: { value: 'Not lost' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add observation' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again');
  expect(screen.getByLabelText('Observation text')).toHaveValue('Not lost');
});

test('document upload uses multipart, preview and download both request authenticated bytes', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:synthetic-preview'); URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const item = { id: 4, name: 'exercise.pdf', type: 'application/pdf', uploadedAt: '2026-12-01T12:00:00Z', uploader: { displayName: 'Parent' } };
  api.mockResolvedValueOnce({ documents: [] }).mockResolvedValueOnce({ document: item });
  documentBlob.mockResolvedValue(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
  const { unmount } = render(<Documents childId={1} />);
  await screen.findByText('No documents yet.');
  fireEvent.change(screen.getByLabelText('Document file'), { target: { files: [new File(['%PDF-1.4'], 'exercise.pdf')] } });
  fireEvent.submit(screen.getByLabelText('Document file').closest('form'));
  await screen.findByRole('button', { name: 'View exercise.pdf' });
  expect(api.mock.calls[1][1].body).toBeInstanceOf(FormData);
  fireEvent.click(screen.getByRole('button', { name: 'View exercise.pdf' }));
  expect(await screen.findByTitle('Document preview')).toHaveAttribute('src', 'blob:synthetic-preview');
  fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:synthetic-preview');
  fireEvent.click(screen.getByRole('button', { name: 'Download exercise.pdf' }));
  await waitFor(() => expect(click).toHaveBeenCalled());
  expect(documentBlob).toHaveBeenCalledWith('/children/1/documents/4/content?download=true');
  unmount();
});

test('document upload or fetch failure is reported', async () => {
  api.mockResolvedValueOnce({ documents: [] }).mockRejectedValueOnce(new Error('Only PDF or image'));
  render(<Documents childId={1} />); await screen.findByText('No documents yet.');
  fireEvent.change(screen.getByLabelText('Document file'), { target: { files: [new File(['text'], 'bad.txt')] } });
  fireEvent.submit(screen.getByLabelText('Document file').closest('form'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Only PDF or image');
});

test('statistics show total and per-area rates, week navigation and empty weeks', async () => {
  api.mockResolvedValueOnce({ total: 3, completed: 2, percentage: 67, areas: [{ area: 'language', total: 3, completed: 2, percentage: 67 }] })
    .mockResolvedValueOnce({ total: 0, areas: [], percentage: null }).mockRejectedValueOnce(new Error('Invalid week'));
  render(<Statistics childId={1} />);
  expect(await screen.findByRole('status')).toHaveTextContent('2 of 3 tasks completed (67%)');
  expect(screen.getByRole('table')).toHaveTextContent('language');
  fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
  expect(await screen.findByText('No tasks in this week.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Previous week' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid week');
});

const summary = { id: 3, text: 'A synthetic task is completed.', provider: 'mock', readerRole: 'parent', feedback: null,
  sources: [{ id: 4, type: 'task', label: 'task #4', path: '/children/1/tasks/4' }] };
test('parent summary has AI label, working source content and saved feedback; changing week clears it', async () => {
  api.mockResolvedValueOnce({ summary }).mockResolvedValueOnce({ task: { title: 'Read a story', status: 'completed', dueDate: '2026-12-01' } })
    .mockResolvedValueOnce({ summary: { ...summary, feedback: 'helpful' } });
  render(<Summary childId={1} user={parent} />);
  fireEvent.click(screen.getByRole('button', { name: 'Generate summary' }));
  expect(await screen.findByText('AI-generated')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'task #4' }));
  expect(await screen.findByRole('region', { name: 'Source record' })).toHaveTextContent('Read a story');
  fireEvent.click(screen.getByRole('button', { name: 'Close source' }));
  fireEvent.click(screen.getByRole('button', { name: 'Helpful' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Feedback saved: helpful');
  fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
  expect(screen.queryByText('AI-generated')).not.toBeInTheDocument();
});

test('specialists see role-specific summary without parent feedback controls, and empty sources are clear', async () => {
  api.mockResolvedValueOnce({ summary: { ...summary, readerRole: 'specialist', provider: 'gemini', sources: [] } });
  render(<Summary childId={1} user={teacher} />);
  fireEvent.click(screen.getByRole('button', { name: 'Generate summary' }));
  await screen.findByText('AI-generated');
  expect(screen.queryByRole('button', { name: 'Helpful' })).not.toBeInTheDocument();
  expect(screen.getByText('No sources for an empty week.')).toBeInTheDocument();
});

test('a provider error leaves no fabricated summary', async () => {
  api.mockRejectedValueOnce(new Error('Summary unavailable'));
  render(<Summary childId={1} user={parent} />);
  fireEvent.click(screen.getByRole('button', { name: 'Generate summary' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Summary unavailable');
  expect(screen.queryByText('AI-generated')).not.toBeInTheDocument();
});
