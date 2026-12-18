import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users } from 'lucide-react';
import { CreateGroupModal } from '../components/CreateGroupModal.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useGroups } from '../hooks/useGroups.js';

export const Dashboard = () => {
  const { groups, loading, error, createGroup } = useGroups();
  const { addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);

  const handleCreate = async (name) => {
    await createGroup(name);
    addToast(`Group "${name}" created`);
  };

  return (
    <div className="container">
      <div className="row-between" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Your Groups</h1>
          <p className="muted" style={{ margin: '0.25rem 0 0' }}>
            Select a group to view expenses, balances, and settle up.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={17} />
          Create Group
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Loading groups...</p>
      ) : groups.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>No groups yet</h2>
          <p className="muted">
            Create your first group for your flat, hostel, or trip to start splitting expenses.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={17} />
            Create Your First Group
          </button>
        </div>
      ) : (
        <div className="grid-cards">
          {groups.map((group) => (
            <Link
              key={group._id}
              to={`/groups/${group._id}`}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <div className="card" style={{ height: '100%' }}>
                <h3 style={{ marginTop: 0, marginBottom: '0.5rem', fontSize: '1.1rem' }}>
                  {group.name}
                </h3>
                <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Users size={15} />
                  <span>
                    {group.members.length} {group.members.length === 1 ? 'member' : 'members'}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <CreateGroupModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
};
