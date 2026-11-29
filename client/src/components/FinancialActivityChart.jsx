import { ArrowUpRight, ArrowDownLeft, TrendingUp, DollarSign } from 'lucide-react';

export function FinancialActivityChart({ dashboard, transactions = [] }) {
  const totalCredit = transactions
    .filter((t) => t.type === 'CREDIT')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalPayment = transactions
    .filter((t) => t.type === 'PAYMENT')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalVolume = totalCredit + totalPayment;
  const creditPercent = totalVolume > 0 ? Math.round((totalCredit / totalVolume) * 100) : 50;
  const paymentPercent = totalVolume > 0 ? 100 - creditPercent : 50;

  // Take the last 7 transactions for the mini bar activity visualizer
  const recentSlice = [...transactions].slice(0, 7).reverse();
  const maxAmount = Math.max(...recentSlice.map((t) => Number(t.amount || 0)), 500);

  return (
    <div className="card chart-card" aria-label="Financial activity breakdown">
      <div className="card-header">
        <div>
          <h3 className="card-title">Financial Activity Breakdown</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Real-time Credit Given vs Collections Received
          </p>
        </div>
        <div className="chart-legend">
          <div className="chart-legend-item">
            <span className="legend-dot credit" />
            <span>Credit ({creditPercent}%)</span>
          </div>
          <div className="chart-legend-item">
            <span className="legend-dot payment" />
            <span>Payments ({paymentPercent}%)</span>
          </div>
        </div>
      </div>

      {/* Visual Volume Bar */}
      <div
        style={{
          width: '100%',
          height: 12,
          borderRadius: 6,
          display: 'flex',
          overflow: 'hidden',
          background: 'var(--bg-surface-hover)',
          margin: '10px 0 20px',
        }}
      >
        <div
          style={{
            width: `${creditPercent}%`,
            background: 'linear-gradient(90deg, #f97316, #ea580c)',
            transition: 'width 0.4s ease',
          }}
          title={`Credit: ₹${totalCredit.toLocaleString('en-IN')}`}
        />
        <div
          style={{
            width: `${paymentPercent}%`,
            background: 'linear-gradient(90deg, #10b981, #059669)',
            transition: 'width 0.4s ease',
          }}
          title={`Payments: ₹${totalPayment.toLocaleString('en-IN')}`}
        />
      </div>

      {/* Activity Timeline Mini-Bars */}
      {recentSlice.length > 0 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              Recent Transaction Volumes
            </span>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Last {recentSlice.length} entries
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 12,
              height: 80,
              padding: '8px 12px',
              background: 'var(--bg-surface-hover)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {recentSlice.map((tx) => {
              const heightPct = Math.max(15, Math.round((Number(tx.amount || 0) / maxAmount) * 100));
              const isCredit = tx.type === 'CREDIT';
              return (
                <div
                  key={tx.id}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    height: '100%',
                    justifyContent: 'flex-end',
                    position: 'relative',
                  }}
                  title={`${tx.customer_name}: ₹${Number(tx.amount).toLocaleString('en-IN')} (${tx.type})`}
                >
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 24,
                      height: `${heightPct}%`,
                      borderRadius: '4px 4px 0 0',
                      background: isCredit ? '#f97316' : '#10b981',
                      transition: 'height 0.3s ease',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '0.65rem',
                      color: 'var(--text-muted)',
                      marginTop: 4,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: 38,
                    }}
                  >
                    {tx.customer_name?.slice(0, 5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
