import { CheckCircle2, UserPlus, AlertCircle, ArrowUpRight, ArrowDownLeft, ShieldCheck } from 'lucide-react';

export function TransactionConfirmCard({
  draft,
  customers,
  onChange,
  onConfirm,
  onCancel,
  isSaving,
}) {
  if (!draft) return null;

  const handleCustomerSelect = (value) => {
    if (value === '__NEW__') {
      onChange({
        ...draft,
        customer_id: null,
        customer_exists: false,
      });
      return;
    }
    const id = Number(value);
    const selected = customers.find((c) => c.id === id);
    if (selected) {
      onChange({
        ...draft,
        customer_id: selected.id,
        customer_name: selected.name,
        customer_exists: true,
        current_outstanding: selected.outstanding_balance,
      });
    }
  };

  const currentBal = Number(draft.current_outstanding || 0);
  const amountVal = Number(draft.amount || 0);
  const isCredit = draft.type === 'CREDIT';
  const projectedBalance = isCredit ? currentBal + amountVal : currentBal - amountVal;

  return (
    <div className="confirm-card" role="region" aria-label="Confirm transaction preview">
      <div className="confirm-header">
        <h3 className="confirm-title">
          <ShieldCheck size={20} color="#0d9488" />
          Confirm Transaction Before Saving
        </h3>
        {!draft.customer_exists ? (
          <span className="badge badge-credit">
            <UserPlus size={13} />
            New customer &ldquo;{draft.customer_name}&rdquo; will be created
          </span>
        ) : (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="badge badge-neutral">
              Current Balance: ₹{currentBal.toLocaleString('en-IN')}
            </span>
            <span className={`badge ${isCredit ? 'badge-credit' : 'badge-payment'}`}>
              New Balance: ₹{projectedBalance.toLocaleString('en-IN')}
            </span>
          </div>
        )}
      </div>

      <div className="confirm-fields">
        <div className="field-group">
          <label className="field-label" htmlFor="confirm-customer-select">
            Customer Name
          </label>
          {customers.length > 0 ? (
            <select
              id="confirm-customer-select"
              className="input"
              value={draft.customer_id || '__NEW__'}
              onChange={(e) => handleCustomerSelect(e.target.value)}
            >
              {!draft.customer_exists && (
                <option value="__NEW__">New: {draft.customer_name}</option>
              )}
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (₹{Number(c.outstanding_balance).toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          ) : (
            <input
              id="confirm-customer-select"
              className="input"
              value={draft.customer_name}
              onChange={(e) => onChange({ ...draft, customer_name: e.target.value })}
            />
          )}
          {!draft.customer_id && (
            <input
              aria-label="New customer name"
              className="input"
              style={{ marginTop: 6 }}
              placeholder="Customer name"
              value={draft.customer_name}
              onChange={(e) => onChange({ ...draft, customer_name: e.target.value })}
            />
          )}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="confirm-type">
            Transaction Type
          </label>
          <select
            id="confirm-type"
            className="input"
            value={draft.type}
            onChange={(e) => onChange({ ...draft, type: e.target.value })}
          >
            <option value="CREDIT">Credit (Udhaar Given)</option>
            <option value="PAYMENT">Payment (Cash Received)</option>
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="confirm-amount">
            Amount in INR (₹)
          </label>
          <input
            id="confirm-amount"
            type="number"
            min="0.01"
            step="0.01"
            className="input"
            value={draft.amount}
            onChange={(e) => onChange({ ...draft, amount: e.target.value })}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="confirm-description">
            Description / Item
          </label>
          <input
            id="confirm-description"
            type="text"
            className="input"
            value={draft.description}
            onChange={(e) => onChange({ ...draft, description: e.target.value })}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="confirm-date">
            Transaction Date
          </label>
          <input
            id="confirm-date"
            type="date"
            className="input"
            value={draft.transaction_date}
            onChange={(e) => onChange({ ...draft, transaction_date: e.target.value })}
          />
        </div>
      </div>

      <div className="confirm-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onConfirm}
          disabled={isSaving}
        >
          <CheckCircle2 size={16} />
          {isSaving ? 'Saving to Ledger...' : 'Confirm & Save Transaction'}
        </button>
      </div>
    </div>
  );
}
