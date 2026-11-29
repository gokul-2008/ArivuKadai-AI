import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useToast } from './Toast';
import { UserPlus, X } from 'lucide-react';

export function CustomerModal({ isOpen, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { showToast } = useToast();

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
    if (!name.trim()) {
      setError('Customer name is required.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const res = await api.createCustomer({
        name: name.trim(),
        phone: phone.trim() || undefined,
      });
      setName('');
      setPhone('');
      showToast(`Customer "${res.customer.name}" created successfully.`, 'success');
      if (onCreated) await onCreated(res.customer);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not create customer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Add new customer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h3 className="modal-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserPlus size={20} color="var(--teal-600)" />
            Add New Customer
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

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="new-customer-name">
              Customer Name *
            </label>
            <input
              id="new-customer-name"
              className="input"
              placeholder="e.g. Ravi or ரவி"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="new-customer-phone">
              Phone Number (Optional)
            </label>
            <input
              id="new-customer-phone"
              type="tel"
              className="input"
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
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
              {isSubmitting ? 'Adding...' : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
