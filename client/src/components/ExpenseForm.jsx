import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { formatPaise, paiseToRupeesInput, rupeesToPaise } from '../utils/money.js';

export const ExpenseForm = ({
  members,
  currentUserId,
  initialExpense = null,
  onSubmit,
  onCancel,
}) => {
  const [description, setDescription] = useState(initialExpense?.description || '');
  const [amountRupees, setAmountRupees] = useState(
    initialExpense ? paiseToRupeesInput(initialExpense.amount) : ''
  );
  const [paidBy, setPaidBy] = useState(
    initialExpense?.paidBy?._id || initialExpense?.paidBy || currentUserId || members[0]?._id || ''
  );
  const [splitType, setSplitType] = useState(initialExpense?.splitType || 'equal');
  const [selectedParticipants, setSelectedParticipants] = useState(() => {
    if (initialExpense?.splits) {
      return initialExpense.splits.map((s) => s.user?._id || s.user);
    }
    return members.map((m) => m._id);
  });
  const [exactShares, setExactShares] = useState(() => {
    const map = {};
    for (const m of members) {
      map[m._id] = '0.00';
    }
    if (initialExpense?.splitType === 'exact' && initialExpense?.splits) {
      for (const s of initialExpense.splits) {
        const uid = s.user?._id || s.user;
        map[uid] = paiseToRupeesInput(s.share);
      }
    }
    return map;
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!paidBy && members.length > 0) {
      setPaidBy(members[0]._id);
    }
  }, [members, paidBy]);

  const toggleParticipant = (memberId) => {
    setSelectedParticipants((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const validateAndBuildPayload = () => {
    const nextErrors = {};
    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      nextErrors.description = 'Description is required';
    } else if (trimmedDesc.length > 100) {
      nextErrors.description = 'Description must be at most 100 characters';
    }

    const amountPaise = rupeesToPaise(amountRupees);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than ₹0';
    }

    if (!paidBy) {
      nextErrors.paidBy = 'Select who paid';
    }

    if (splitType === 'equal') {
      if (selectedParticipants.length === 0) {
        nextErrors.participants = 'Select at least one participant';
      }
    } else {
      let sumPaise = 0;
      const splits = [];
      for (const m of members) {
        const sharePaise = rupeesToPaise(exactShares[m._id] ?? '0');
        if (!Number.isInteger(sharePaise) || sharePaise < 0) {
          nextErrors.splits = 'All exact shares must be valid non-negative amounts';
          break;
        }
        if (sharePaise > 0) {
          splits.push({ user: m._id, share: sharePaise });
        }
        sumPaise += sharePaise;
      }
      if (!nextErrors.splits && Number.isInteger(amountPaise) && sumPaise !== amountPaise) {
        nextErrors.splits = `Exact splits (${formatPaise(sumPaise)}) must equal total (${formatPaise(amountPaise)})`;
      }
      if (!nextErrors.splits && splits.length === 0) {
        nextErrors.splits = 'At least one member must have a share';
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return null;
    }

    if (splitType === 'equal') {
      return {
        description: trimmedDesc,
        amount: amountPaise,
        paidBy,
        splitType: 'equal',
        participants: selectedParticipants,
      };
    }

    const splits = members
      .map((m) => ({
        user: m._id,
        share: rupeesToPaise(exactShares[m._id] ?? '0'),
      }))
      .filter((s) => s.share > 0);

    return {
      description: trimmedDesc,
      amount: amountPaise,
      paidBy,
      splitType: 'exact',
      splits,
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const payload = validateAndBuildPayload();
    if (!payload) return;

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (Array.isArray(apiErrors) && apiErrors.length > 0) {
        const mapped = {};
        for (const item of apiErrors) {
          mapped[item.field] = item.message;
        }
        setErrors(mapped);
      }
      setServerError(err.response?.data?.message || 'Failed to save expense');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="expense-form-title">
      <div className="modal-panel">
        <div className="row-between" style={{ marginBottom: '1rem' }}>
          <h2 id="expense-form-title" style={{ margin: 0, fontSize: '1.15rem' }}>
            {initialExpense ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {serverError && <div className="alert-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="exp-description">
              Description
            </label>
            <input
              id="exp-description"
              className="form-input"
              type="text"
              placeholder="e.g., Groceries, WiFi bill"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            {errors.description && <div className="field-error">{errors.description}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="exp-amount">
              Amount (₹)
            </label>
            <input
              id="exp-amount"
              className="form-input"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="e.g., 1200.00"
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
            />
            {errors.amount && <div className="field-error">{errors.amount}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="exp-paid-by">
              Paid By
            </label>
            <select
              id="exp-paid-by"
              className="form-select"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
            >
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
            </select>
            {errors.paidBy && <div className="field-error">{errors.paidBy}</div>}
          </div>

          <div className="form-group">
            <span className="form-label">Split Type</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className={`btn btn-sm ${splitType === 'equal' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSplitType('equal')}
              >
                Equal
              </button>
              <button
                type="button"
                className={`btn btn-sm ${splitType === 'exact' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSplitType('exact')}
              >
                Exact Amounts
              </button>
            </div>
          </div>

          {splitType === 'equal' ? (
            <div className="form-group">
              <span className="form-label">Participants</span>
              <div className="list-stack" style={{ gap: '0.4rem' }}>
                {members.map((m) => (
                  <label
                    key={m._id}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedParticipants.includes(m._id)}
                      onChange={() => toggleParticipant(m._id)}
                    />
                    <span>{m.name}</span>
                  </label>
                ))}
              </div>
              {errors.participants && <div className="field-error">{errors.participants}</div>}
            </div>
          ) : (
            <div className="form-group">
              <span className="form-label">Exact Shares (₹)</span>
              <div className="list-stack" style={{ gap: '0.5rem' }}>
                {members.map((m) => (
                  <div key={m._id} className="row-between">
                    <label htmlFor={`share-${m._id}`} style={{ fontSize: '0.9rem' }}>
                      {m.name}
                    </label>
                    <input
                      id={`share-${m._id}`}
                      className="form-input"
                      style={{ width: '130px' }}
                      type="number"
                      step="0.01"
                      min="0"
                      value={exactShares[m._id] ?? '0.00'}
                      onChange={(e) =>
                        setExactShares((prev) => ({ ...prev, [m._id]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </div>
              {errors.splits && <div className="field-error">{errors.splits}</div>}
            </div>
          )}

          <div className="row-between" style={{ justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : initialExpense ? 'Update Expense' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
