import { useState } from 'react';
import { Search, UserPlus, Phone, ArrowUpRight, ArrowDownLeft, ChevronRight, CheckCircle2 } from 'lucide-react';

export function CustomersPage({
  customers,
  searchQuery,
  onSearchChange,
  onSelectCustomer,
  onOpenAddCustomer,
}) {
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'DUE' | 'CLEARED'

  const filteredCustomers = customers.filter((c) => {
    const bal = Number(c.outstanding_balance || 0);
    if (filterMode === 'DUE' && bal <= 0) return false;
    if (filterMode === 'CLEARED' && bal > 0) return false;
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers Ledger</h1>
          <p className="page-subtitle">
            Track individual customer Udhaar, payments, and complete account histories
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-primary" onClick={onOpenAddCustomer}>
            <UserPlus size={16} />
            Add Customer
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 18 }}>
          <div className="search-box" style={{ flex: 1, minWidth: 260, position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Search customers by name or phone..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="lang-toggle" role="group" aria-label="Customer filter">
              <button
                type="button"
                className={`lang-pill ${filterMode === 'ALL' ? 'active' : ''}`}
                onClick={() => setFilterMode('ALL')}
              >
                All ({customers.length})
              </button>
              <button
                type="button"
                className={`lang-pill ${filterMode === 'DUE' ? 'active' : ''}`}
                onClick={() => setFilterMode('DUE')}
              >
                Due Balance
              </button>
              <button
                type="button"
                className={`lang-pill ${filterMode === 'CLEARED' ? 'active' : ''}`}
                onClick={() => setFilterMode('CLEARED')}
              >
                Cleared
              </button>
            </div>
          </div>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="empty-state">
            <p>
              {searchQuery
                ? `No customers found matching "${searchQuery}".`
                : 'No customers match the selected filter.'}
            </p>
          </div>
        ) : (
          <div className="customer-list">
            {filteredCustomers.map((customer) => {
              const bal = Number(customer.outstanding_balance || 0);
              const hasBalance = bal > 0;
              return (
                <button
                  key={customer.id}
                  type="button"
                  className="customer-row"
                  onClick={() => onSelectCustomer(customer.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="customer-info">
                    <div className="customer-avatar">
                      {customer.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="customer-name">{customer.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {customer.phone ? (
                          <>
                            <Phone size={12} /> {customer.phone}
                          </>
                        ) : (
                          'No phone recorded'
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <div style={{ textAlign: 'right', display: 'none' /* Tablet+ can show */ }}>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Credit: ₹{Number(customer.total_credit || 0).toLocaleString('en-IN')}</div>
                    </div>

                    <div className="customer-balance-block">
                      <div
                        className="customer-balance-value"
                        style={{ color: hasBalance ? 'var(--credit-text)' : 'var(--payment-text)' }}
                      >
                        ₹{bal.toLocaleString('en-IN')}
                      </div>
                      <span className={`badge ${hasBalance ? 'badge-credit' : 'badge-payment'}`}>
                        {hasBalance ? 'Due' : 'Cleared'}
                      </span>
                    </div>

                    <ChevronRight size={18} color="var(--text-muted)" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
