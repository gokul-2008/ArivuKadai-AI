import { Plus, UserPlus, Database, ArrowRight, TrendingUp } from 'lucide-react';
import { VoiceAssistant } from '../components/VoiceAssistant';
import { StatCards } from '../components/StatCards';
import { FinancialActivityChart } from '../components/FinancialActivityChart';

export function DashboardPage({
  dashboard,
  customers,
  onTransactionSaved,
  onSelectCustomer,
  onOpenAddCustomer,
  onOpenManualTx,
  onNavigate,
  onLoadDemoData,
  isSeeding,
}) {
  const recentTransactions = dashboard?.recent_transactions || [];
  const customersPreview = dashboard?.customers_preview || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Shop Credit Overview</h1>
          <p className="page-subtitle">
            Manage daily Udhaar, log payments, and track balances with natural voice commands
          </p>
        </div>
        <div className="header-actions">
          {dashboard?.total_customers === 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onLoadDemoData}
              disabled={isSeeding}
            >
              <Database size={16} />
              {isSeeding ? 'Loading Sample Data...' : 'Load Sample Kirana Data'}
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onOpenAddCustomer}>
            <UserPlus size={16} />
            Add Customer
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onOpenManualTx()}>
            <Plus size={16} />
            New Entry
          </button>
        </div>
      </div>

      <VoiceAssistant customers={customers} onTransactionSaved={onTransactionSaved} />

      <StatCards dashboard={dashboard} />

      <FinancialActivityChart dashboard={dashboard} transactions={recentTransactions} />

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Transactions</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Latest credit and payment activity</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('ledger')}
            >
              View Full Ledger <ArrowRight size={14} />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="empty-state">
              <p>No transactions recorded yet.</p>
              <span style={{ fontSize: '0.82rem' }}>
                Tap the microphone above or click &ldquo;New Entry&rdquo; to record a transaction.
              </span>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Date</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((tx) => (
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
                      <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{tx.transaction_date}</td>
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

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Customer Balances</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Top active balances</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('customers')}
            >
              All Customers <ArrowRight size={14} />
            </button>
          </div>

          {customersPreview.length === 0 ? (
            <div className="empty-state">
              <p>No customers registered yet.</p>
              <span style={{ fontSize: '0.82rem' }}>
                Speak a command or click &ldquo;Add Customer&rdquo; to start.
              </span>
            </div>
          ) : (
            <div className="customer-list">
              {customersPreview.map((customer) => {
                const bal = Number(customer.outstanding_balance || 0);
                const hasBalance = bal > 0;
                return (
                  <button
                    key={customer.id}
                    type="button"
                    className="customer-row"
                    onClick={() => onSelectCustomer(customer.id)}
                  >
                    <div className="customer-info">
                      <div className="customer-avatar">
                        {customer.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="customer-name">{customer.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {customer.transaction_count} txn{customer.transaction_count === 1 ? '' : 's'}
                          {customer.phone ? ` · ${customer.phone}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="customer-balance-block">
                      <div
                        className="customer-balance-value"
                        style={{ color: hasBalance ? 'var(--credit-text)' : 'var(--payment-text)' }}
                      >
                        ₹{bal.toLocaleString('en-IN')}
                      </div>
                      <span className={`badge ${hasBalance ? 'badge-credit' : 'badge-payment'}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                        {hasBalance ? 'Udhaar Due' : 'Cleared'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
