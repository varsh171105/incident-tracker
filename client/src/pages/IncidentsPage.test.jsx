import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listIncidents } from '../api/incidents.js';
import IncidentsPage from './IncidentsPage.jsx';

// Replace the real API module so the page can be tested without a server.
vi.mock('../api/incidents.js', () => ({ listIncidents: vi.fn() }));

const incident = {
  id: '6b250f51a0630312d7433b52',
  title: 'Checkout API returning 502 errors',
  service: 'payments-api',
  severity: 'critical',
  status: 'identified',
  reportedBy: 'Priya',
  assignee: null,
  createdAt: new Date(Date.now() - 95 * 60_000).toISOString(),
  resolvedAt: null,
};

const page = (data, total = data.length) => ({
  data,
  pagination: { page: 1, limit: 10, total, totalPages: Math.max(1, Math.ceil(total / 10)) },
});

function renderAt(url) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/incidents" element={<IncidentsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('IncidentsPage', () => {
  beforeEach(() => vi.mocked(listIncidents).mockReset());

  it('lists incidents returned by the API', async () => {
    vi.mocked(listIncidents).mockResolvedValue(page([incident]));
    renderAt('/incidents');

    const link = await screen.findByRole('link', { name: incident.title });
    expect(link).toHaveAttribute('href', `/incidents/${incident.id}`);
    expect(screen.getByText('Unassigned')).toBeInTheDocument();
    expect(screen.getByText(/Page 1 of 1 · 1 incident$/)).toBeInTheDocument();
  });

  it('reads filters from the URL and sends them to the API', async () => {
    vi.mocked(listIncidents).mockResolvedValue(page([]));
    renderAt('/incidents?status=active&severity=high&sort=severity');

    await screen.findByText('No incidents match these filters.');
    expect(listIncidents).toHaveBeenCalledWith(
      {
        search: '',
        status: 'active',
        severity: 'high',
        service: '',
        sort: 'severity',
        page: 1,
        limit: 10,
      },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(screen.getByLabelText('Status')).toHaveValue('active');
  });

  it('filters by service after the user stops typing', async () => {
    const user = userEvent.setup();
    vi.mocked(listIncidents).mockResolvedValue(page([incident]));
    renderAt('/incidents');
    await screen.findByRole('link', { name: incident.title });

    await user.type(screen.getByLabelText('Service'), 'payments-api');

    await waitFor(() =>
      expect(listIncidents).toHaveBeenLastCalledWith(
        expect.objectContaining({ service: 'payments-api' }),
        expect.anything(),
      ),
    );
    // One request on load + one after typing, not one per keystroke.
    expect(listIncidents).toHaveBeenCalledTimes(2);
  });

  it('searches after the user stops typing', async () => {
    const user = userEvent.setup();
    vi.mocked(listIncidents).mockResolvedValue(page([incident]));
    renderAt('/incidents');
    await screen.findByRole('link', { name: incident.title });

    await user.type(screen.getByLabelText('Search'), 'checkout');

    await waitFor(() =>
      expect(listIncidents).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'checkout' }),
        expect.anything(),
      ),
    );
    // One request on load + one after typing, not one per keystroke.
    expect(listIncidents).toHaveBeenCalledTimes(2);
  });

  it('shows an error with a retry button when the API fails', async () => {
    const user = userEvent.setup();
    vi.mocked(listIncidents)
      .mockRejectedValueOnce(new Error('Cannot reach the server.'))
      .mockResolvedValueOnce(page([incident]));
    renderAt('/incidents');

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: incident.title })).toBeInTheDocument();
  });

  it('invites the user to report the first incident when there are none', async () => {
    vi.mocked(listIncidents).mockResolvedValue(page([]));
    renderAt('/incidents');
    expect(await screen.findByText('No incidents yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Report incident' })).toHaveAttribute(
      'href',
      '/incidents/new',
    );
  });
});
