import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useToast } from './Toast';
import { PlusCircle, X, ShieldCheck } from 'lucide-react';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ManualTransactionModal({
  isOpen,
  customers,
  defaultCustomerId = '',
  defaultType = 'CREDIT',
  onClose,
  onSaved,
}) {
  const [customerId, setCustomerId] = useState(defaultCustomerId);
  const [type, setType] = useState(defaultType);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [transactionDate, setTransactionDate] = useState(getTodayIso());
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen) {
      setCustomerId(defaultCustomerId || (customers[0]?.id ? String(customers[0].id) : ''));
      setType(defaultType);
      setAmount('');
      setDescription(defaultType === 'PAYMENT' ? 'Cash payment' : '');
      setTransactionDate(getTodayIso());
      setError(null);
    }
  }, [isOpen, defaultCustomerId, defaultType, customers]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!customerId) {
      setError('Please select a customer.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }
    if (!description.trim()) {
      setError('Description is required.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const saved = await api.createTransaction({
        customer_id: Number(customerId),
        type,
        amount: numericAmount,
        description: description.trim(),
        transaction_date: transactionDate,
      });

      const selectedCust = customers.find((c) => String(c.id) === String(customerId));
      const custName = selectedCust?.name || 'Customer';
      showToast(
        `Recorded ₹${numericAmount.toLocaleString('en-IN')} ${type.toLowerCase()} for ${custName}.`,
        'success'
      );

      if (onSaved) await onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save transaction.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCust = customers.find((c) => String(c.id) === String(customerId));
  const currentBal = Number(selectedCust?.outstanding_balance || 0);
  const numericAmount = Number(amount || 0);
  const projectedBal = type === 'CREDIT' ? currentBal + numericAmount : currentBal - numericAmount;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Record transaction"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h3 className="modal-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlusCircle size={20} color="var(--teal-600)" />
            Record Transaction Entry
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close dialog"
            style={{ padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        {error && <div className="alert-error" style={{ marginBottom: 16 }}>{error}</div>}

        {customers.length === 0 ? (
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: 16 }}>
              Please add a customer first before recording a manual transaction.
            </p>
            <div className="confirm-actions">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <form className="modal-form" onSubmit={handleSubmit}>
            <div className="field-group">
              <label className="field-label" htmlFor="manual-tx-customer">
                Customer Name
              </label>
              <select
                id="manual-tx-customer"
                className="input"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Balance: ₹{Number(c.outstanding_balance).toLocaleString('en-IN')})
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="manual-tx-type">
                Transaction Type
              </label>
              <select
                id="manual-tx-type"
                className="input"
                value={type}
                onChange={(e) => {
                  const newType = e.target.value;
                  setType(newType);
                  if (newType === 'PAYMENT' && !description) {
                    setDescription('Cash payment');
                  }
                }}
              >
                <option value="CREDIT">Credit (Udhaar Given)</option>
                <option value="PAYMENT">Payment (Cash Received)</option>
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="manual-tx-amount">
                Amount in INR (₹)
              </label>
              <input
                id="manual-tx-amount"
                type="number"
                min="0.01"
                step="0.01"
                className="input"
                placeholder="e.g. 250"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
              />
            </div>

            {selectedCust && numericAmount > 0 && (
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-surface-hover)',
                  fontSize: '0.8rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>Projected New Balance:</span>
                <strong>₹{projectedBal.toLocaleString('en-IN')}</strong>
              </div>
            )}

            <div className="field-group">
              <label className="field-label" htmlFor="manual-tx-desc">
                Description / Items
              </label>
              <input
                id="manual-tx-desc"
                className="input"
                placeholder={type === 'CREDIT' ? 'e.g. Rice 5kg, Dal, Spices or மளிகை' : 'e.g. Cash payment or UPI'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="manual-tx-date">
                Date
              </label>
              <input
                id="manual-tx-date"
                type="date"
                className="input"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
              />
            </div>

            <div className="confirm-actions" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Recording...' : 'Record Transaction'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
