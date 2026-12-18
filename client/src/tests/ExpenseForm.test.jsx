import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ExpenseForm } from '../components/ExpenseForm.jsx';

describe('ExpenseForm', () => {
  const members = [
    { _id: 'u1', name: 'Aman', email: 'aman@example.com' },
    { _id: 'u2', name: 'Riya', email: 'riya@example.com' },
  ];

  it('shows validation errors when submitting empty form', () => {
    const onSubmit = vi.fn();
    render(
      <ExpenseForm
        members={members}
        currentUserId="u1"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add Expense' }));

    expect(screen.getByText('Description is required')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid amount greater than ₹0')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows exact split sum mismatch error', () => {
    const onSubmit = vi.fn();
    render(
      <ExpenseForm
        members={members}
        currentUserId="u1"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Dinner' } });
    fireEvent.change(screen.getByLabelText('Amount (₹)'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Exact Amounts' }));
    fireEvent.change(screen.getByLabelText('Aman'), { target: { value: '60' } });
    fireEvent.change(screen.getByLabelText('Riya'), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Expense' }));

    expect(screen.getByText(/Exact splits .* must equal total/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
