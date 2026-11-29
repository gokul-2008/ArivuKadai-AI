import { IndianRupee, Users, ArrowUpRight, ArrowDownLeft, TrendingUp } from 'lucide-react';

export function StatCards({ dashboard }) {
  const totalOutstanding = dashboard?.total_outstanding ?? 0;
  const totalCustomers = dashboard?.total_customers ?? 0;
  const todayCredit = dashboard?.today?.total_credit ?? 0;
  const todayPayment = dashboard?.today?.total_payment ?? 0;
  const todayCount = dashboard?.today?.transaction_count ?? 0;

  return (
    <div className="stats-grid">
      <div className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Total Outstanding</span>
          <div className="stat-icon" style={{ background: 'rgba(13, 148, 136, 0.12)', color: 'var(--teal-600)' }}>
            <IndianRupee size={18} />
          </div>
        </div>
        <div className="stat-value">₹{Number(totalOutstanding).toLocaleString('en-IN')}</div>
        <div className="stat-meta">Active Kirana Udhaar across shop</div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span className="stat-label">Total Customers</span>
          <div className="stat-icon" style={{ background: 'rgba(2, 132, 199, 0.12)', color: '#0284c7' }}>
            <Users size={18} />
          </div>
        </div>
        <div className="stat-value">{totalCustomers}</div>
        <div className="stat-meta">Registered Kirana accounts</div>
      </div>

      <div className="stat-card credit">
        <div className="stat-top">
          <span className="stat-label">Today&apos;s Credit</span>
          <div className="stat-icon" style={{ background: 'var(--credit-bg)', color: 'var(--credit-text)' }}>
            <ArrowUpRight size={18} />
          </div>
        </div>
        <div className="stat-value" style={{ color: 'var(--credit-text)' }}>
          ₹{Number(todayCredit).toLocaleString('en-IN')}
        </div>
        <div className="stat-meta">{todayCount} total entries today</div>
      </div>

      <div className="stat-card payment">
        <div className="stat-top">
          <span className="stat-label">Today&apos;s Payments</span>
          <div className="stat-icon" style={{ background: 'var(--payment-bg)', color: 'var(--payment-text)' }}>
            <ArrowDownLeft size={18} />
          </div>
        </div>
        <div className="stat-value" style={{ color: 'var(--payment-text)' }}>
          ₹{Number(todayPayment).toLocaleString('en-IN')}
        </div>
        <div className="stat-meta">Cash / UPI collected today</div>
      </div>
    </div>
  );
}
