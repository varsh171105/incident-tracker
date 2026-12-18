import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import StatusControl from './StatusControl.jsx';

describe('StatusControl', () => {
  it('only offers the moves the workflow allows', () => {
    render(<StatusControl status="open" onChange={vi.fn()} />);

    // From "open" you can start investigating or resolve directly...
    expect(screen.getByRole('button', { name: /Investigating/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Resolved/ })).toBeInTheDocument();
    // ...but not jump to "identified" or "monitoring".
    expect(screen.queryByRole('button', { name: /Identified/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Monitoring/ })).not.toBeInTheDocument();
  });

  it('sends the new status and the optional note', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn().mockResolvedValue();
    render(<StatusControl status="open" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /Investigating/ }));
    await user.type(screen.getByLabelText(/Note/), '  Checking gateway logs  ');
    await user.click(screen.getByRole('button', { name: 'Move to Investigating' }));

    expect(onChange).toHaveBeenCalledWith({
      status: 'investigating',
      note: 'Checking gateway logs',
    });
  });

  it('requires a resolution note before resolving', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn().mockResolvedValue();
    render(<StatusControl status="monitoring" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /Resolved/ }));
    await user.click(screen.getByRole('button', { name: 'Resolve incident' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Add a resolution note');
    expect(onChange).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Resolution note/), 'Rolled back the release');
    await user.click(screen.getByRole('button', { name: 'Resolve incident' }));
    expect(onChange).toHaveBeenCalledWith({ status: 'resolved', note: 'Rolled back the release' });
  });

  it('keeps the form open and shows the error when the API rejects the change', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn().mockRejectedValue(new Error('Cannot change status from "open"'));
    render(<StatusControl status="open" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /Investigating/ }));
    await user.click(screen.getByRole('button', { name: 'Move to Investigating' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot change status');
    expect(screen.getByRole('button', { name: 'Move to Investigating' })).toBeInTheDocument();
  });

  it('offers re-opening a resolved incident', () => {
    render(<StatusControl status="resolved" onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Open.*Re-open/ })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('marks stops the incident skipped', () => {
    render(<StatusControl status="resolved" visited={['open', 'resolved']} onChange={vi.fn()} />);
    expect(screen.getAllByText('Skipped')).toHaveLength(3); // investigating, identified, monitoring
  });
});
