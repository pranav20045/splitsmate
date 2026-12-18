import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ExpenseForm } from '../components/ExpenseForm.jsx';

describe('ExpenseForm', () => {
  const members = [
    { _id: 'u1', name: 'Aman', email: 'aman@example.com' },
    { _id: 'u2', name: 'Riya', email: 'riya@example.com' },
    { _id: 'u3', name: 'Kabir', email: 'kabir@example.com' },
  ];

  it('shows validation messages for empty participants, invalid shares, and missing description', () => {
    const onSubmit = vi.fn();
    render(
      <ExpenseForm
        members={members}
        currentUserId="u1"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    const submitBtn = screen.getByRole('button', { name: 'Add Expense' });
    expect(submitBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText('Select at least one participant')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
    fireEvent.change(screen.getByLabelText('Amount (₹)'), { target: { value: '300' } });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);
    expect(screen.getByText('Description is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Shares' }));
    fireEvent.change(screen.getByLabelText('Aman shares'), { target: { value: '0' } });
    expect(screen.getByText('Each share must be a positive integer')).toBeInTheDocument();
    expect(submitBtn).toBeDisabled();
  });

  it('computes live remaining indicators for Exact and Percentage splits', () => {
    render(
      <ExpenseForm
        members={members}
        currentUserId="u1"
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Amount (₹)'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Exact' }));

    fireEvent.change(screen.getByLabelText('Aman exact amount'), { target: { value: '60' } });
    fireEvent.change(screen.getByLabelText('Riya exact amount'), { target: { value: '20' } });
    expect(screen.getByText('₹20.00 left to assign')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Kabir exact amount'), { target: { value: '30' } });
    expect(screen.getByText('₹10.00 over')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Percentage' }));
    fireEvent.change(screen.getByLabelText('Aman percentage'), { target: { value: '50' } });
    fireEvent.change(screen.getByLabelText('Riya percentage'), { target: { value: '30' } });
    expect(screen.getByText('20% left')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Kabir percentage'), { target: { value: '30' } });
    expect(screen.getByText('10% over')).toBeInTheDocument();
  });

  it('removes input and updates totals immediately when unchecking a member', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ExpenseForm
        members={members}
        currentUserId="u1"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Cab' } });
    fireEvent.change(screen.getByLabelText('Amount (₹)'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Percentage' }));

    fireEvent.change(screen.getByLabelText('Aman percentage'), { target: { value: '60' } });
    fireEvent.change(screen.getByLabelText('Riya percentage'), { target: { value: '40' } });
    fireEvent.change(screen.getByLabelText('Kabir percentage'), { target: { value: '20' } });
    expect(screen.getByText('20% over')).toBeInTheDocument();

    // Uncheck Kabir -> his input disappears and remaining becomes 100% assigned
    fireEvent.click(screen.getByRole('checkbox', { name: 'Kabir' }));
    expect(screen.queryByLabelText('Kabir percentage')).not.toBeInTheDocument();
    expect(screen.getByText('100% assigned')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add Expense' }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        description: 'Cab',
        amount: 10000,
        paidBy: 'u1',
        splitType: 'percentage',
        participants: [
          { user: 'u1', value: 6000 },
          { user: 'u2', value: 4000 },
        ],
      });
    });
  });

  it('prefills edit mode from stored value and participants', () => {
    const initialExpense = {
      _id: 'e1',
      description: 'Internet',
      amount: 100000,
      paidBy: { _id: 'u1', name: 'Aman' },
      splitType: 'shares',
      splits: [
        { user: { _id: 'u1', name: 'Aman' }, value: 2, share: 66667 },
        { user: { _id: 'u2', name: 'Riya' }, value: 1, share: 33333 },
      ],
    };

    render(
      <ExpenseForm
        members={members}
        currentUserId="u1"
        initialExpense={initialExpense}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Aman shares')).toHaveValue(2);
    expect(screen.getByLabelText('Riya shares')).toHaveValue(1);
    expect(screen.queryByLabelText('Kabir shares')).not.toBeInTheDocument();
  });
});
