import { useState } from 'react';
import { UserPlus } from 'lucide-react';

export const MembersTab = ({ members, onAddMember }) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Enter a valid email address');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onAddMember(trimmed);
      setEmail('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add member');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="list-stack" style={{ gap: '1.25rem' }}>
      <div className="card">
        <h3 style={{ marginTop: 0, marginBottom: '0.85rem', fontSize: '1.05rem' }}>
          Add Member by Email
        </h3>
        {error && <div className="alert-error">{error}</div>}
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            className="form-input"
            style={{ flex: 1, minWidth: '220px' }}
            type="email"
            placeholder="registered-friend@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <UserPlus size={16} />
            {submitting ? 'Adding...' : 'Add Member'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0, marginBottom: '0.85rem', fontSize: '1.05rem' }}>
          Group Members ({members.length})
        </h3>
        <div className="list-stack" style={{ gap: '0.6rem' }}>
          {members.map((m) => (
            <div key={m._id} className="row-between">
              <div>
                <div style={{ fontWeight: 500 }}>{m.name}</div>
                <div className="muted" style={{ fontSize: '0.82rem' }}>
                  {m.email}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
