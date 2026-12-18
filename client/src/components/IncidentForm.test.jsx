import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/http.js';
import IncidentForm from './IncidentForm.jsx';

function renderForm(props = {}) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue();
  render(<IncidentForm mode="create" onSubmit={onSubmit} onCancel={vi.fn()} {...props} />);
  return { onSubmit, user: userEvent.setup() };
}

async function fillValidForm(user) {
  await user.type(screen.getByLabelText('Title'), '  Search is down  ');
  await user.type(screen.getByLabelText('Affected service'), 'search-service');
  await user.click(screen.getByLabelText(/SEV2/));
  await user.type(screen.getByLabelText('What is happening?'), 'Every search returns HTTP 500.');
  await user.type(screen.getByLabelText('Reported by'), 'Ananya');
}

describe('IncidentForm', () => {
  it('shows an error for each invalid field and does not submit', async () => {
    const { onSubmit, user } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Report incident' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Fix the highlighted fields');
    expect(screen.getByText(/title of at least 5 characters/)).toBeInTheDocument();
    expect(screen.getByText('Name the affected service')).toBeInTheDocument();
    expect(screen.getByText('Choose a severity')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Title')).toHaveFocus(); // first invalid field gets focus
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed values', async () => {
    const { onSubmit, user } = renderForm();

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Report incident' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Search is down',
      service: 'search-service',
      severity: 'high',
      description: 'Every search returns HTTP 500.',
      assignee: '',
      reportedBy: 'Ananya',
    });
  });

  it('shows field errors returned by the API', async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError('Validation failed', {
        status: 400,
        details: [{ field: 'service', message: 'Affected service is too long' }],
      }),
    );
    const { user } = renderForm({ onSubmit });

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Report incident' }));

    expect(await screen.findByText('Affected service is too long')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('The server rejected some fields');
  });

  it('in edit mode starts from the current values and hides "Reported by"', () => {
    renderForm({
      mode: 'edit',
      initialValues: {
        title: 'Existing incident',
        service: 'cdn',
        severity: 'low',
        description: 'Something old',
        assignee: 'Nikhil',
      },
    });

    expect(screen.getByLabelText('Title')).toHaveValue('Existing incident');
    expect(screen.getByLabelText(/SEV4/)).toBeChecked();
    expect(screen.queryByLabelText('Reported by')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  });
});
