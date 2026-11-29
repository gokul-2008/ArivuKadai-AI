import { ArrowLeft, Plus, Phone, ArrowUpRight, ArrowDownLeft, Calendar } from 'lucide-react';
import { TableSkeleton } from '../components/Skeleton';

export function CustomerDetailPage({
  detail,
  loading,
  onBack,
  onRecordEntry,
}) {
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            <ArrowLeft size={16} /> Back
          </button>
        </div>
        <div className="card">
          <TableSkeleton rows={4} cols={4} />
        </div>
      </div>
    );
  }

  if (!detail || !detail.customer) {
    return (
      <div className="card">
        <p>Customer not found.</p>
        <button type="button" className="btn btn-secondary" onClick={onBack} style={{ marginTop: 12 }}>
          <ArrowLeft size={16} /> Back to Customers
        </button>
      </div>
    );
  }

  const { customer, transactions = [] } = detail;
  const balance = Number(customer.outstanding_balance || 0);
  const totalCredit = Number(customer.total_credit || 0);
  const totalPayment = Number(customer.total_payment || 0);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            <ArrowLeft size={16} />
            Back
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="customer-avatar" style={{ width: 44, height: 44, fontSize: '1.2rem' }}>
              {customer.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="page-title" style={{ marginBottom: 0 }}>{customer.name}</h1>
              <p className="page-subtitle" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {customer.phone ? (
                  <>
                    <Phone size={13} /> {customer.phone}
                  </>
                ) : (
                  'Registered Kirana Customer'
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onRecordEntry(customer.id, 'PAYMENT')}
          >
            <ArrowDownLeft size={16} />
            Receive Payment
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onRecordEntry(customer.id, 'CREDIT')}
          >
            <ArrowUpRight size={16} />
            Give Credit (Udhaar)
          </button>
        </div>
      </div>

      {/* Account KPI Highlights */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Current Outstanding</span>
          </div>
          <div
            className="stat-value"
            style={{ color: balance > 0 ? 'var(--credit-text)' : 'var(--payment-text)' }}
          >
            ₹{balance.toLocaleString('en-IN')}
          </div>
          <div className="stat-meta">
            {balance > 0 ? 'Customer owes this amount' : 'Account is fully settled'}
          </div>
        </div>

        <div className="stat-card credit">
          <div className="stat-top">
            <span className="stat-label">Total Credit Taken</span>
            <div className="stat-icon" style={{ background: 'var(--credit-bg)', color: 'var(--credit-text)' }}>
              <ArrowUpRight size={18} />
            </div>
          </div>
          <div className="stat-value">₹{totalCredit.toLocaleString('en-IN')}</div>
          <div className="stat-meta">Cumulative purchase credit</div>
        </div>

        <div className="stat-card payment">
          <div className="stat-top">
            <span className="stat-label">Total Payments Made</span>
            <div className="stat-icon" style={{ background: 'var(--payment-bg)', color: 'var(--payment-text)' }}>
              <ArrowDownLeft size={18} />
            </div>
          </div>
          <div className="stat-value">₹{totalPayment.toLocaleString('en-IN')}</div>
          <div className="stat-meta">Cumulative payments collected</div>
        </div>
      </div>

      {/* Transaction History Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Transaction History</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              All credit and settlement entries for {customer.name}
            </p>
          </div>
          <span className="badge badge-neutral">{transactions.length} record{transactions.length === 1 ? '' : 's'}</span>
        </div>

        {transactions.length === 0 ? (
          <div className="empty-state">
            <p>No transaction history for this customer yet.</p>
            <span style={{ fontSize: '0.82rem' }}>
              Click &ldquo;Give Credit&rdquo; or &ldquo;Receive Payment&rdquo; above to record the first entry.
            </span>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                      {tx.transaction_date}
                    </td>
                    <td>
                      <span className={`badge ${tx.type === 'CREDIT' ? 'badge-credit' : 'badge-payment'}`}>
                        {tx.type === 'CREDIT' ? 'Credit' : 'Payment'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{tx.description}</td>
                    <td>
                      <strong style={{ fontSize: '0.95rem' }}>
                        ₹{Number(tx.amount).toLocaleString('en-IN')}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
