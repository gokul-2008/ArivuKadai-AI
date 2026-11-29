import { useState, useMemo } from 'react';
import { Plus, Search, Filter, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

export function LedgerPage({ transactions, onOpenManualTx, onSelectCustomer }) {
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (dateFilter && tx.transaction_date !== dateFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const custMatch = tx.customer_name?.toLowerCase().includes(q);
        const descMatch = tx.description?.toLowerCase().includes(q);
        if (!custMatch && !descMatch) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, dateFilter, searchQuery]);

  const totalFilteredAmount = useMemo(() => {
    return filtered.reduce((acc, t) => acc + Number(t.amount || 0), 0);
  }, [filtered]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Credit Ledger</h1>
          <p className="page-subtitle">
            Auditable log of all shop customer credit sales and cash collections
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={() => onOpenManualTx()}>
            <Plus size={16} />
            Record Entry
          </button>
        </div>
      </div>

      <div className="card">
        {/* Advanced Filter Toolbar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 20,
          }}
        >
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1, minWidth: 260 }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="search"
                className="input"
                style={{ paddingLeft: 36 }}
                placeholder="Search by customer or item..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <input
              type="date"
              className="input"
              style={{ width: 'auto' }}
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              title="Filter by specific date"
            />
            {dateFilter && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setDateFilter('')}
              >
                Clear Date
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div className="lang-toggle" role="group" aria-label="Transaction type filter">
              {['ALL', 'CREDIT', 'PAYMENT'].map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`lang-pill ${typeFilter === f ? 'active' : ''}`}
                  onClick={() => setTypeFilter(f)}
                >
                  {f === 'ALL' ? 'All Entries' : f === 'CREDIT' ? 'Credit Only' : 'Payments Only'}
                </button>
              ))}
            </div>
            <span className="badge badge-neutral">{filtered.length} entries</span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <p>No ledger entries match your filter criteria.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => (
                  <tr key={tx.id}>
                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                      {tx.transaction_date}
                    </td>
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
