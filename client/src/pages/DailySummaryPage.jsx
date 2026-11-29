import { Calendar, ArrowUpRight, ArrowDownLeft, Receipt, IndianRupee } from 'lucide-react';

export function DailySummaryPage({ summary, onSelectCustomer }) {
  const txList = summary?.transactions || [];
  const totalCredit = Number(summary?.total_credit || 0);
  const totalPayment = Number(summary?.total_payment || 0);
  const netChange = totalCredit - totalPayment;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Daily Activity Summary</h1>
          <p className="page-subtitle">
            Financial breakdown report for {summary?.date || 'Today'}
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card credit">
          <div className="stat-top">
            <span className="stat-label">Credit Given Today</span>
            <div className="stat-icon" style={{ background: 'var(--credit-bg)', color: 'var(--credit-text)' }}>
              <ArrowUpRight size={18} />
            </div>
          </div>
          <div className="stat-value" style={{ color: 'var(--credit-text)' }}>
            ₹{totalCredit.toLocaleString('en-IN')}
          </div>
          <div className="stat-meta">New Udhaar issued to customers</div>
        </div>

        <div className="stat-card payment">
          <div className="stat-top">
            <span className="stat-label">Payments Collected Today</span>
            <div className="stat-icon" style={{ background: 'var(--payment-bg)', color: 'var(--payment-text)' }}>
              <ArrowDownLeft size={18} />
            </div>
          </div>
          <div className="stat-value" style={{ color: 'var(--payment-text)' }}>
            ₹{totalPayment.toLocaleString('en-IN')}
          </div>
          <div className="stat-meta">Cash / UPI settlements received</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Daily Transactions</span>
            <div className="stat-icon" style={{ background: 'rgba(2, 132, 199, 0.12)', color: '#0284c7' }}>
              <Receipt size={18} />
            </div>
          </div>
          <div className="stat-value">{summary?.transaction_count ?? 0}</div>
          <div className="stat-meta">Completed entries today</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Total Shop Outstanding</span>
            <div className="stat-icon" style={{ background: 'rgba(13, 148, 136, 0.12)', color: 'var(--teal-600)' }}>
              <IndianRupee size={18} />
            </div>
          </div>
          <div className="stat-value">
            ₹{Number(summary?.current_total_outstanding || 0).toLocaleString('en-IN')}
          </div>
          <div className="stat-meta">Active debt balance across shop</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Today&apos;s Transaction Entries</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Chronological ledger activity for today</p>
          </div>
          <span className="badge badge-neutral">{txList.length} entry{txList.length === 1 ? '' : 's'}</span>
        </div>

        {txList.length === 0 ? (
          <div className="empty-state">
            <p>No transactions recorded today yet.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {txList.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '2px 6px', fontWeight: 700, color: 'var(--teal-600)' }}
                        onClick={() => onSelectCustomer(tx.customer_id)}
                      >
                        {tx.customer_name}
                      </button>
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
