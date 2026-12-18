import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  basisPointsToPercentInput,
  formatPaise,
  paiseToRupeesInput,
  percentToBasisPoints,
  rupeesToPaise,
} from '../utils/money.js';

const SPLIT_TYPES = [
  { key: 'equal', label: 'Equal' },
  { key: 'exact', label: 'Exact' },
  { key: 'percentage', label: 'Percentage' },
  { key: 'shares', label: 'Shares' },
];

const formatPercentLabel = (bps) => `${Number((Math.abs(bps) / 100).toFixed(2))}%`;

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
    if (initialExpense?.splits?.length) {
      return initialExpense.splits.map((s) => s.user?._id || s.user);
    }
    return members.map((m) => m._id);
  });

  const [exactInputs, setExactInputs] = useState(() => {
    const map = {};
    for (const m of members) map[m._id] = '0.00';
    if (initialExpense?.splitType === 'exact' && initialExpense?.splits) {
      for (const s of initialExpense.splits) {
        const uid = s.user?._id || s.user;
        const paise = s.value ?? s.share;
        map[uid] = paiseToRupeesInput(paise);
      }
    }
    return map;
  });

  const [percentInputs, setPercentInputs] = useState(() => {
    const map = {};
    for (const m of members) map[m._id] = '0.00';
    if (initialExpense?.splitType === 'percentage' && initialExpense?.splits) {
      for (const s of initialExpense.splits) {
        const uid = s.user?._id || s.user;
        map[uid] = basisPointsToPercentInput(s.value);
      }
    }
    return map;
  });

  const [shareInputs, setShareInputs] = useState(() => {
    const map = {};
    for (const m of members) map[m._id] = '1';
    if (initialExpense?.splitType === 'shares' && initialExpense?.splits) {
      for (const s of initialExpense.splits) {
        const uid = s.user?._id || s.user;
        map[uid] = String(s.value ?? 1);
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

  const selectedSet = useMemo(() => new Set(selectedParticipants), [selectedParticipants]);
  const selectedMembers = useMemo(
    () => members.filter((m) => selectedSet.has(m._id)),
    [members, selectedSet]
  );

  const amountPaise = rupeesToPaise(amountRupees);
  const hasValidAmount = Number.isInteger(amountPaise) && amountPaise > 0;

  const toggleParticipant = (memberId) => {
    setSelectedParticipants((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleSelectAll = () => {
    setSelectedParticipants(members.map((m) => m._id));
  };

  const handleClear = () => {
    setSelectedParticipants([]);
  };

  const equalPreviewMap = useMemo(() => {
    const map = {};
    if (!hasValidAmount || selectedMembers.length === 0) return map;
    const count = selectedMembers.length;
    const base = Math.floor(amountPaise / count);
    const rem = amountPaise % count;
    selectedMembers.forEach((m, idx) => {
      map[m._id] = base + (idx < rem ? 1 : 0);
    });
    return map;
  }, [hasValidAmount, amountPaise, selectedMembers]);

  const splitStatus = useMemo(() => {
    if (selectedMembers.length === 0) {
      return { valid: false, message: 'Select at least one participant', indicator: null };
    }

    if (splitType === 'equal') {
      return { valid: hasValidAmount, message: '', indicator: null };
    }

    if (splitType === 'exact') {
      let sumPaise = 0;
      for (const m of selectedMembers) {
        const val = rupeesToPaise(exactInputs[m._id] ?? '');
        if (!Number.isInteger(val) || val < 0) {
          return {
            valid: false,
            message: 'Enter valid non-negative rupee amounts for all selected members',
            indicator: null,
          };
        }
        sumPaise += val;
      }
      if (!hasValidAmount) {
        return { valid: false, message: '', indicator: null };
      }
      const diff = amountPaise - sumPaise;
      const indicator =
        diff > 0
          ? { text: `${formatPaise(diff)} left to assign`, tone: 'neutral' }
          : diff < 0
            ? { text: `${formatPaise(-diff)} over`, tone: 'negative' }
            : { text: 'Exact total matched', tone: 'positive' };
      return {
        valid: diff === 0,
        message: diff !== 0 ? 'Exact splits must equal total amount' : '',
        indicator,
      };
    }

    if (splitType === 'percentage') {
      let sumBps = 0;
      for (const m of selectedMembers) {
        const bps = percentToBasisPoints(percentInputs[m._id] ?? '');
        if (!Number.isInteger(bps) || bps < 0) {
          return {
            valid: false,
            message: 'Enter valid non-negative percentages for all selected members',
            indicator: null,
          };
        }
        sumBps += bps;
      }
      const diffBps = 10000 - sumBps;
      const indicator =
        diffBps > 0
          ? { text: `${formatPercentLabel(diffBps)} left`, tone: 'neutral' }
          : diffBps < 0
            ? { text: `${formatPercentLabel(diffBps)} over`, tone: 'negative' }
            : { text: '100% assigned', tone: 'positive' };
      return {
        valid: hasValidAmount && diffBps === 0,
        message: diffBps !== 0 ? 'Percentages must sum to 100%' : '',
        indicator,
      };
    }

    // shares
    for (const m of selectedMembers) {
      const raw = shareInputs[m._id];
      const num = Number(raw);
      if (raw === '' || !Number.isInteger(num) || num <= 0) {
        return {
          valid: false,
          message: 'Each share must be a positive integer',
          indicator: null,
        };
      }
    }

    return { valid: hasValidAmount, message: '', indicator: null };
  }, [
    selectedMembers,
    splitType,
    hasValidAmount,
    amountPaise,
    exactInputs,
    percentInputs,
    shareInputs,
  ]);

  const buildPayload = () => {
    const nextErrors = {};
    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      nextErrors.description = 'Description is required';
    } else if (trimmedDesc.length > 100) {
      nextErrors.description = 'Description must be at most 100 characters';
    }

    if (!hasValidAmount) {
      nextErrors.amount = 'Enter a valid amount greater than ₹0';
    }

    if (!paidBy) {
      nextErrors.paidBy = 'Select who paid';
    }

    if (!splitStatus.valid) {
      nextErrors.participants = splitStatus.message || 'Complete the split details';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return null;
    }

    const participants = selectedMembers.map((m) => {
      if (splitType === 'equal') {
        return { user: m._id };
      }
      if (splitType === 'exact') {
        return { user: m._id, value: rupeesToPaise(exactInputs[m._id]) };
      }
      if (splitType === 'percentage') {
        return { user: m._id, value: percentToBasisPoints(percentInputs[m._id]) };
      }
      return { user: m._id, value: Number(shareInputs[m._id]) };
    });

    return {
      description: trimmedDesc,
      amount: amountPaise,
      paidBy,
      splitType,
      participants,
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const payload = buildPayload();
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
            <div className="row-between" style={{ marginBottom: '0.4rem' }}>
              <span className="form-label" style={{ marginBottom: 0 }}>
                Split between
              </span>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleSelectAll}>
                  Select all
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleClear}>
                  Clear
                </button>
              </div>
            </div>
            <div className="list-stack" style={{ gap: '0.35rem' }}>
              {members.map((m) => (
                <label
                  key={m._id}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}
                >
                  <input
                    type="checkbox"
                    checked={selectedSet.has(m._id)}
                    onChange={() => toggleParticipant(m._id)}
                  />
                  <span>{m.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <span className="form-label">Split Type</span>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {SPLIT_TYPES.map((type) => (
                <button
                  key={type.key}
                  type="button"
                  className={`btn btn-sm ${splitType === type.key ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setSplitType(type.key)}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          {selectedMembers.length > 0 && (
            <div className="form-group">
              <div className="row-between" style={{ marginBottom: '0.45rem' }}>
                <span className="form-label" style={{ marginBottom: 0 }}>
                  {splitType === 'equal'
                    ? 'Equal preview'
                    : splitType === 'exact'
                      ? 'Exact amounts (₹)'
                      : splitType === 'percentage'
                        ? 'Percentages (%)'
                        : 'Shares (weights)'}
                </span>
                {splitStatus.indicator && (
                  <span className={`badge badge-${splitStatus.indicator.tone}`}>
                    {splitStatus.indicator.text}
                  </span>
                )}
              </div>

              <div className="list-stack" style={{ gap: '0.5rem' }}>
                {selectedMembers.map((m) => (
                  <div key={m._id} className="row-between">
                    <label htmlFor={`split-input-${m._id}`} style={{ fontSize: '0.9rem' }}>
                      {m.name}
                    </label>

                    {splitType === 'equal' && (
                      <span className="muted" style={{ fontWeight: 500 }}>
                        {hasValidAmount ? formatPaise(equalPreviewMap[m._id] ?? 0) : '—'}
                      </span>
                    )}

                    {splitType === 'exact' && (
                      <input
                        id={`split-input-${m._id}`}
                        aria-label={`${m.name} exact amount`}
                        className="form-input"
                        style={{ width: '130px' }}
                        type="number"
                        step="0.01"
                        min="0"
                        value={exactInputs[m._id] ?? '0.00'}
                        onChange={(e) =>
                          setExactInputs((prev) => ({ ...prev, [m._id]: e.target.value }))
                        }
                      />
                    )}

                    {splitType === 'percentage' && (
                      <input
                        id={`split-input-${m._id}`}
                        aria-label={`${m.name} percentage`}
                        className="form-input"
                        style={{ width: '130px' }}
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={percentInputs[m._id] ?? '0.00'}
                        onChange={(e) =>
                          setPercentInputs((prev) => ({ ...prev, [m._id]: e.target.value }))
                        }
                      />
                    )}

                    {splitType === 'shares' && (
                      <input
                        id={`split-input-${m._id}`}
                        aria-label={`${m.name} shares`}
                        className="form-input"
                        style={{ width: '130px' }}
                        type="number"
                        step="1"
                        min="1"
                        value={shareInputs[m._id] ?? '1'}
                        onChange={(e) =>
                          setShareInputs((prev) => ({ ...prev, [m._id]: e.target.value }))
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(splitStatus.message || errors.participants) && (
            <div className="field-error" style={{ marginBottom: '0.75rem' }}>
              {errors.participants || splitStatus.message}
            </div>
          )}

          <div className="row-between" style={{ justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !splitStatus.valid}
            >
              {submitting ? 'Saving...' : initialExpense ? 'Update Expense' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
