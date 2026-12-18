import { useEffect, useState } from 'react';
import { formatPaise, paiseToRupeesInput, rupeesToPaise } from '../utils/money.js';

export const SettleUpTab = ({ members, settlements, prefill = null, onRecordSettlement }) => {
  const [from, setFrom] = useState(prefill?.from?._id || members[0]?._id || '');
  const [to, setTo] = useState(prefill?.to?._id || members[1]?._id || members[0]?._id || '');
  const [amountRupees, setAmountRupees] = useState(
    prefill?.amount ? paiseToRupeesInput(prefill.amount) : ''
  );
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (prefill) {
      setFrom(prefill.from?._id || '');
      setTo(prefill.to?._id || '');
      setAmountRupees(prefill.amount ? paiseToRupeesInput(prefill.amount) : '');
    }
  }, [prefill]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!from || !to) {
      setError('Select both payer and recipient');
      return;
    }
    if (from === to) {
      setError('Payer and recipient must be different members');
      return;
    }

    const amountPaise = rupeesToPaise(amountRupees);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      setError('Enter a valid amount greater than ₹0');
      return;
    }

    setSubmitting(true);
    try {
      await onRecordSettlement({
        from,
        to,
        amount: amountPaise,
        note: note.trim(),
      });
      setAmountRupees('');
      setNote('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record settlement');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="list-stack" style={{ gap: '1.25rem' }}>
      <div className="card">
        <h3 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.05rem' }}>
          Record a Settlement Payment
        </h3>
        {error && <div className="alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="settle-from">
                From (Payer)
              </label>
              <select
                id="settle-from"
                className="form-select"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              >
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="settle-to">
                To (Recipient)
              </label>
              <select
                id="settle-to"
                className="form-select"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              >
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="settle-amount">
                Amount (₹)
              </label>
              <input
                id="settle-amount"
                className="form-input"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g., 400.00"
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="settle-note">
              Note (optional)
            </label>
            <input
              id="settle-note"
              className="form-input"
              type="text"
              placeholder="e.g., Paid via UPI"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting || members.length < 2}>
            {submitting ? 'Recording...' : 'Record Payment'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0, marginBottom: '0.85rem', fontSize: '1.05rem' }}>
          Settlement History
        </h3>
        {settlements.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            No settlements recorded yet.
          </p>
        ) : (
          <div className="list-stack" style={{ gap: '0.65rem' }}>
            {settlements.map((s) => (
              <div key={s._id} className="row-between">
                <div>
                  <div>
                    <strong>{s.from?.name}</strong> paid <strong>{s.to?.name}</strong>
                    {s.note ? ` — ${s.note}` : ''}
                  </div>
                  <div className="muted" style={{ fontSize: '0.8rem' }}>
                    {new Date(s.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                </div>
                <span className="badge badge-positive">{formatPaise(s.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
