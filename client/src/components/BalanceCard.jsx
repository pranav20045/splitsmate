import { ArrowRight } from 'lucide-react';
import { formatPaise } from '../utils/money.js';

export const BalanceCard = ({ balances, suggestions, onQuickSettle }) => {
  return (
    <div className="list-stack" style={{ gap: '1.25rem' }}>
      <div className="card">
        <h3 style={{ marginTop: 0, marginBottom: '0.85rem', fontSize: '1.05rem' }}>
          Member Net Balances
        </h3>
        {balances.length === 0 ? (
          <p className="muted">No members in this group yet.</p>
        ) : (
          <div className="list-stack" style={{ gap: '0.6rem' }}>
            {balances.map(({ user, netBalance }) => {
              const badgeClass =
                netBalance > 0
                  ? 'badge-positive'
                  : netBalance < 0
                    ? 'badge-negative'
                    : 'badge-neutral';
              const label =
                netBalance > 0
                  ? `Gets back ${formatPaise(netBalance)}`
                  : netBalance < 0
                    ? `Owes ${formatPaise(-netBalance)}`
                    : 'Settled up';

              return (
                <div key={user._id} className="row-between">
                  <div>
                    <div style={{ fontWeight: 500 }}>{user.name}</div>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>
                      {user.email}
                    </div>
                  </div>
                  <span className={`badge ${badgeClass}`}>{label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0, marginBottom: '0.85rem', fontSize: '1.05rem' }}>
          Suggested Settlements
        </h3>
        {suggestions.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            All balances are settled! Nobody owes anything.
          </p>
        ) : (
          <div className="list-stack" style={{ gap: '0.75rem' }}>
            {suggestions.map((item, idx) => (
              <div
                key={`${item.from._id}-${item.to._id}-${idx}`}
                className="row-between"
                style={{
                  padding: '0.65rem 0.75rem',
                  background: 'var(--surface-muted)',
                  borderRadius: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong>{item.from.name}</strong>
                  <ArrowRight size={15} className="muted" />
                  <strong>{item.to.name}</strong>
                  <span className="badge badge-neutral">{formatPaise(item.amount)}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onQuickSettle(item)}
                >
                  Settle
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
