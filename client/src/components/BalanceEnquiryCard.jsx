import { Volume2, VolumeX, X } from 'lucide-react';

export function BalanceEnquiryCard({
  result,
  ttsSupported,
  isSpeaking,
  onSpeak,
  onStopSpeak,
  onClose,
}) {
  if (!result || !result.enquiry) return null;
  const { enquiry, intent } = result;
  const transactions = enquiry.transactions || [];

  return (
    <div className="enquiry-card" role="region" aria-label="Voice enquiry response">
      <div className="confirm-header">
        <span className="badge badge-payment">
          {intent === 'TODAY_CREDITS'
            ? "Today's Credit Summary"
            : intent === 'TOTAL_OUTSTANDING'
              ? 'Shop Total Outstanding'
              : intent === 'HIGHEST_OUTSTANDING'
                ? 'Highest Outstanding Debt'
                : intent === 'CUSTOMER_PAYMENTS'
                  ? 'Customer Payments'
                  : intent === 'AMBIGUOUS_CUSTOMER'
                    ? 'Customer Clarification Needed'
                    : 'Customer Balance Enquiry'}
        </span>

        <div style={{ display: 'flex', gap: 8 }}>
          {ttsSupported && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={isSpeaking ? onStopSpeak : () => onSpeak(enquiry.spokenText)}
            >
              {isSpeaking ? <VolumeX size={15} /> : <Volume2 size={15} />}
              {isSpeaking ? 'Stop Audio' : 'Speak Answer'}
            </button>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close answer">
            <X size={16} />
          </button>
        </div>
      </div>

      <p className="enquiry-answer">{enquiry.answer}</p>

      {enquiry.customer && (
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
          <span>Total Credit: <strong>₹{Number(enquiry.customer.total_credit).toLocaleString('en-IN')}</strong></span>
          <span>Total Paid: <strong>₹{Number(enquiry.customer.total_payment).toLocaleString('en-IN')}</strong></span>
          <span>Outstanding: <strong>₹{Number(enquiry.customer.outstanding_balance).toLocaleString('en-IN')}</strong></span>
        </div>
      )}

      {transactions.length > 0 && (
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Description</th>
                <th>Date</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {transactions.slice(0, 6).map((tx) => (
                <tr key={tx.id}>
                  <td>{tx.customer_name}</td>
                  <td>{tx.description}</td>
                  <td>{tx.transaction_date}</td>
                  <td>
                    <strong>₹{Number(tx.amount).toLocaleString('en-IN')}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
