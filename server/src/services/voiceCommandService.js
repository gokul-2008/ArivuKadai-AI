import { findCustomerByName, listCustomers } from './customerService.js';
import { getDashboardData, getTodaySummary } from './dashboardService.js';
import { listTransactions } from './transactionService.js';
import { parseVoiceCommand } from './aiParserService.js';
import { AppError } from '../middleware/errorHandler.js';

function formatRupees(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

/**
 * Process a voice/text command without mutating DB:
 * - For RECORD_TRANSACTION: returns extracted preview for explicit user confirmation.
 * - For Enquiries: queries SQLite and returns real data + spoken reply.
 */
export async function processVoiceInput({ transcript, language = 'en-IN' }) {
  const text = typeof transcript === 'string' ? transcript.trim() : '';
  if (!text) {
    throw new AppError('Transcript text is required.', 400);
  }

  const existingCustomers = listCustomers();
  const parsed = await parseVoiceCommand(text, existingCustomers, language);
  const isTamil = String(language).startsWith('ta');

  if (parsed.intent === 'AMBIGUOUS_CUSTOMER') {
    const candidateList = parsed.candidates?.join(', ') || '';
    const answer = isTamil
      ? `${candidateList} போன்ற பல வாடிக்கையாளர்கள் உள்ளனர். தயவுசெய்து முழுப் பெயரை குறிப்பிடவும்.`
      : `Multiple customers match (${candidateList}). Please specify the exact name.`;
    return {
      intent: 'AMBIGUOUS_CUSTOMER',
      requiresConfirmation: false,
      parserSource: parsed.parserSource,
      rawText: text,
      enquiry: {
        found: false,
        isAmbiguous: true,
        candidates: parsed.candidates || [],
        answer,
        spokenText: answer,
      },
      error: answer,
    };
  }

  if (parsed.intent === 'RECORD_TRANSACTION') {
    const matchedCustomer = findCustomerByName(parsed.customerName);
    return {
      intent: 'RECORD_TRANSACTION',
      requiresConfirmation: true,
      parserSource: parsed.parserSource,
      rawText: text,
      draft: {
        customer_id: matchedCustomer ? matchedCustomer.id : null,
        customer_name: matchedCustomer ? matchedCustomer.name : parsed.customerName,
        customer_exists: Boolean(matchedCustomer),
        current_outstanding: matchedCustomer ? matchedCustomer.outstanding_balance : 0,
        type: parsed.type,
        amount: parsed.amount,
        description: parsed.description,
        transaction_date: parsed.transactionDate,
      },
    };
  }

  if (parsed.intent === 'BALANCE_ENQUIRY') {
    const customer = parsed.customerName ? findCustomerByName(parsed.customerName) : null;
    if (!customer) {
      const nameLabel = parsed.customerName || 'that customer';
      const spokenText = isTamil
        ? `${nameLabel} என்ற வாடிக்கையாளர் கணக்கு இல்லை.`
        : `No customer named ${nameLabel} was found in your ledger.`;
      return {
        intent: 'BALANCE_ENQUIRY',
        requiresConfirmation: false,
        parserSource: parsed.parserSource,
        rawText: text,
        enquiry: {
          found: false,
          customer_name: parsed.customerName || null,
          answer: spokenText,
          spokenText,
        },
      };
    }

    let answer;
    if (customer.outstanding_balance > 0) {
      answer = isTamil
        ? `${customer.name} உங்களுக்கு ${formatRupees(customer.outstanding_balance)} பாக்கி தர வேண்டும்.`
        : `${customer.name} currently owes you ${formatRupees(customer.outstanding_balance)}.`;
    } else if (customer.outstanding_balance < 0) {
      const advance = Math.abs(customer.outstanding_balance);
      answer = isTamil
        ? `${customer.name} ${formatRupees(advance)} முன்பணம் கொடுத்துள்ளார்.`
        : `${customer.name} has an advance credit of ${formatRupees(advance)}.`;
    } else {
      answer = isTamil
        ? `${customer.name} எந்த பாக்கியும் இல்லை.`
        : `${customer.name} has no pending balance (₹0).`;
    }

    return {
      intent: 'BALANCE_ENQUIRY',
      requiresConfirmation: false,
      parserSource: parsed.parserSource,
      rawText: text,
      enquiry: {
        found: true,
        customer,
        outstanding_balance: customer.outstanding_balance,
        total_credit: customer.total_credit,
        total_payment: customer.total_payment,
        answer,
        spokenText: answer,
      },
    };
  }

  if (parsed.intent === 'CUSTOMER_PAYMENTS') {
    const customer = parsed.customerName ? findCustomerByName(parsed.customerName) : null;
    if (!customer) {
      const nameLabel = parsed.customerName || 'that customer';
      const answer = isTamil
        ? `${nameLabel} என்ற வாடிக்கையாளர் கணக்கு இல்லை.`
        : `No customer named ${nameLabel} was found in your ledger.`;
      return {
        intent: 'CUSTOMER_PAYMENTS',
        requiresConfirmation: false,
        parserSource: parsed.parserSource,
        rawText: text,
        enquiry: { found: false, answer, spokenText: answer },
      };
    }

    const payments = listTransactions({ customerId: customer.id, type: 'PAYMENT', limit: 20 });
    const answer = isTamil
      ? `${customer.name} மொத்தம் ${formatRupees(customer.total_payment)} செலுத்தியுள்ளார். மீதி பாக்கி ${formatRupees(customer.outstanding_balance)}.`
      : `${customer.name} has paid ${formatRupees(customer.total_payment)} in total. Remaining balance is ${formatRupees(customer.outstanding_balance)}.`;

    return {
      intent: 'CUSTOMER_PAYMENTS',
      requiresConfirmation: false,
      parserSource: parsed.parserSource,
      rawText: text,
      enquiry: {
        found: true,
        customer,
        total_payment: customer.total_payment,
        outstanding_balance: customer.outstanding_balance,
        transactions: payments,
        answer,
        spokenText: answer,
      },
    };
  }

  if (parsed.intent === 'HIGHEST_OUTSTANDING') {
    const customers = listCustomers();
    const debtorList = customers
      .filter((c) => c.outstanding_balance > 0)
      .sort((a, b) => b.outstanding_balance - a.outstanding_balance);

    const topDebtor = debtorList[0] || null;
    let answer;
    if (topDebtor) {
      answer = isTamil
        ? `${topDebtor.name} அதிகபட்சமாக ${formatRupees(topDebtor.outstanding_balance)} பாக்கி வைத்துள்ளார்.`
        : `${topDebtor.name} has the highest outstanding balance of ${formatRupees(topDebtor.outstanding_balance)}.`;
    } else {
      answer = isTamil
        ? 'தற்போது யாருக்கும் கடன் பாக்கி இல்லை.'
        : 'No customer has an outstanding balance right now.';
    }

    return {
      intent: 'HIGHEST_OUTSTANDING',
      requiresConfirmation: false,
      parserSource: parsed.parserSource,
      rawText: text,
      enquiry: {
        found: Boolean(topDebtor),
        customer: topDebtor,
        outstanding_balance: topDebtor ? topDebtor.outstanding_balance : 0,
        answer,
        spokenText: answer,
      },
    };
  }

  if (parsed.intent === 'TOTAL_OUTSTANDING') {
    const dashboard = getDashboardData();
    const answer = isTamil
      ? `உங்கள் மொத்த கடன் பாக்கி ${formatRupees(dashboard.total_outstanding)}. மொத்த வாடிக்கையாளர்கள் ${dashboard.total_customers}.`
      : `Your total outstanding credit across ${dashboard.total_customers} customers is ${formatRupees(dashboard.total_outstanding)}.`;

    return {
      intent: 'TOTAL_OUTSTANDING',
      requiresConfirmation: false,
      parserSource: parsed.parserSource,
      rawText: text,
      enquiry: {
        found: true,
        total_outstanding: dashboard.total_outstanding,
        total_customers: dashboard.total_customers,
        answer,
        spokenText: answer,
      },
    };
  }

  if (parsed.intent === 'TODAY_CREDITS') {
    const summary = getTodaySummary();
    const creditTransactions = summary.transactions.filter((t) => t.type === 'CREDIT');
    const answer = isTamil
      ? `இன்று ${creditTransactions.length} கடன் பரிவர்த்தனைகள், மொத்தம் ${formatRupees(summary.total_credit)}.`
      : `Today you recorded ${creditTransactions.length} credit transaction${creditTransactions.length === 1 ? '' : 's'} totaling ${formatRupees(summary.total_credit)}.`;

    return {
      intent: 'TODAY_CREDITS',
      requiresConfirmation: false,
      parserSource: parsed.parserSource,
      rawText: text,
      enquiry: {
        found: true,
        date: summary.date,
        total_credit: summary.total_credit,
        transactions: creditTransactions,
        answer,
        spokenText: answer,
      },
    };
  }

  return {
    intent: 'UNKNOWN',
    requiresConfirmation: false,
    parserSource: parsed.parserSource,
    rawText: text,
    error:
      parsed.error ||
      'Could not understand command. Try "Ravi bought groceries worth 300 rupees on credit today" or "How much does Ravi owe me?"',
  };
}
