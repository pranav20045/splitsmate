import { Pencil, Trash2 } from 'lucide-react';
import { formatPaise } from '../utils/money.js';

export const ExpenseList = ({
  expenses,
  members,
  currentUserId,
  paidByFilter,
  onFilterChange,
  onEdit,
  onDelete,
}) => {
  return (
    <div>
      <div className="row-between" style={{ marginBottom: '1rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Expenses</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <label htmlFor="filter-paid-by" className="muted">
            Paid by:
          </label>
          <select
            id="filter-paid-by"
            className="form-select"
            style={{ width: 'auto', minWidth: '150px' }}
            value={paidByFilter}
            onChange={(e) => onFilterChange(e.target.value)}
          >
            <option value="">All members</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {expenses.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="muted" style={{ margin: 0 }}>
            No expenses yet. Add your first shared expense to get started.
          </p>
        </div>
      ) : (
        <div className="list-stack">
          {expenses.map((expense) => {
            const creatorId = expense.createdBy?._id || expense.createdBy;
            const isCreator = creatorId === currentUserId;
            const dateStr = new Date(expense.date || expense.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <div key={expense._id} className="card">
                <div className="row-between">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '1rem' }}>{expense.description}</div>
                    <div className="muted">
                      Paid by <strong>{expense.paidBy?.name || 'Member'}</strong> • {dateStr} •{' '}
                      <span style={{ textTransform: 'capitalize' }}>{expense.splitType}</span> split •{' '}
                      Split among {expense.splits?.length || 0}{' '}
                      {(expense.splits?.length || 0) === 1 ? 'member' : 'members'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                      {formatPaise(expense.amount)}
                    </span>
                    {isCreator && (
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onEdit(expense)}
                          aria-label={`Edit ${expense.description}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onDelete(expense._id)}
                          aria-label={`Delete ${expense.description}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
