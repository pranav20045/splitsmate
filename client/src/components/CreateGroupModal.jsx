import { useState } from 'react';
import { X } from 'lucide-react';

export const CreateGroupModal = ({ isOpen, onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setError('Group name must be between 2 and 60 characters');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onCreate(trimmed);
      setName('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create group');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="create-group-title">
      <div className="modal-panel">
        <div className="row-between" style={{ marginBottom: '1rem' }}>
          <h2 id="create-group-title" style={{ margin: 0, fontSize: '1.15rem' }}>
            Create a New Group
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="group-name-input">
              Group Name
            </label>
            <input
              id="group-name-input"
              className="form-input"
              type="text"
              placeholder="e.g., Flat 402, Goa Trip"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
            {error && <div className="field-error">{error}</div>}
          </div>

          <div className="row-between" style={{ justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
