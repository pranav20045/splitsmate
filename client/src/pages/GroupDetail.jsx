import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { createExpenseApi, deleteExpenseApi, updateExpenseApi } from '../api/expenses.api.js';
import { addMemberApi, deleteGroupApi } from '../api/groups.api.js';
import { createSettlementApi } from '../api/settlements.api.js';
import { BalanceCard } from '../components/BalanceCard.jsx';
import { ExpenseForm } from '../components/ExpenseForm.jsx';
import { ExpenseList } from '../components/ExpenseList.jsx';
import { MembersTab } from '../components/MembersTab.jsx';
import { SettleUpTab } from '../components/SettleUpTab.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useGroupDetail } from '../hooks/useGroupDetail.js';

export const GroupDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();
  const {
    group,
    expenses,
    balances,
    suggestions,
    settlements,
    paidByFilter,
    setPaidByFilter,
    loading,
    error,
    refreshAll,
  } = useGroupDetail(id);

  const [activeTab, setActiveTab] = useState('expenses');
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [settlePrefill, setSettlePrefill] = useState(null);

  if (loading && !group) {
    return (
      <div className="container">
        <p className="muted">Loading group...</p>
      </div>
    );
  }

  if (error && !group) {
    return (
      <div className="container">
        <div className="alert-error">{error}</div>
        <Link to="/" className="btn btn-secondary">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  if (!group) return null;

  const isGroupCreator = (group.createdBy?._id || group.createdBy) === user._id;

  const handleSaveExpense = async (payload) => {
    if (editingExpense) {
      await updateExpenseApi(editingExpense._id, payload);
      addToast('Expense updated');
    } else {
      await createExpenseApi(group._id, payload);
      addToast('Expense added');
    }
    setShowExpenseModal(false);
    setEditingExpense(null);
    await refreshAll();
  };

  const handleDeleteExpense = async (expenseId) => {
    await deleteExpenseApi(expenseId);
    addToast('Expense deleted');
    await refreshAll();
  };

  const handleAddMember = async (email) => {
    await addMemberApi(group._id, email);
    addToast('Member added to group');
    await refreshAll();
  };

  const handleRecordSettlement = async (payload) => {
    await createSettlementApi(group._id, payload);
    addToast('Settlement recorded');
    setSettlePrefill(null);
    await refreshAll();
  };

  const handleQuickSettle = (suggestion) => {
    setSettlePrefill(suggestion);
    setActiveTab('settle');
  };

  const handleDeleteGroup = async () => {
    await deleteGroupApi(group._id);
    addToast('Group deleted');
    navigate('/');
  };

  return (
    <div className="container">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/" className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <ArrowLeft size={15} />
          Back to groups
        </Link>
      </div>

      <div className="row-between" style={{ marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem' }}>{group.name}</h1>
          <p className="muted" style={{ margin: '0.2rem 0 0' }}>
            {group.members.length} {group.members.length === 1 ? 'member' : 'members'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingExpense(null);
              setShowExpenseModal(true);
            }}
          >
            <Plus size={16} />
            Add Expense
          </button>
          {isGroupCreator && (
            <button type="button" className="btn btn-danger" onClick={handleDeleteGroup}>
              <Trash2 size={16} />
              Delete Group
            </button>
          )}
        </div>
      </div>

      <div className="tabs" role="tablist">
        {[
          { key: 'expenses', label: 'Expenses' },
          { key: 'balances', label: 'Balances' },
          { key: 'settle', label: 'Settle up' },
          { key: 'members', label: 'Members' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'expenses' && (
        <ExpenseList
          expenses={expenses}
          members={group.members}
          currentUserId={user._id}
          paidByFilter={paidByFilter}
          onFilterChange={setPaidByFilter}
          onEdit={(exp) => {
            setEditingExpense(exp);
            setShowExpenseModal(true);
          }}
          onDelete={handleDeleteExpense}
        />
      )}

      {activeTab === 'balances' && (
        <BalanceCard
          balances={balances}
          suggestions={suggestions}
          onQuickSettle={handleQuickSettle}
        />
      )}

      {activeTab === 'settle' && (
        <SettleUpTab
          members={group.members}
          settlements={settlements}
          prefill={settlePrefill}
          onRecordSettlement={handleRecordSettlement}
        />
      )}

      {activeTab === 'members' && (
        <MembersTab members={group.members} onAddMember={handleAddMember} />
      )}

      {showExpenseModal && (
        <ExpenseForm
          members={group.members}
          currentUserId={user._id}
          initialExpense={editingExpense}
          onSubmit={handleSaveExpense}
          onCancel={() => {
            setShowExpenseModal(false);
            setEditingExpense(null);
          }}
        />
      )}
    </div>
  );
};
