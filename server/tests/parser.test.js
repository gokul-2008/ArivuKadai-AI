import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseCommandLocally } from '../src/utils/parserFallback.js';
import { parseVoiceCommand } from '../src/services/aiParserService.js';

describe('AI Parser Fallback (Deterministic Local Parser)', () => {
  const existingCustomers = [
    { id: 1, name: 'Ravi' },
    { id: 2, name: 'Meena' },
    { id: 3, name: 'Karthik' },
  ];

  it('extracts English credit transaction from natural speech', () => {
    const parsed = parseCommandLocally(
      'Ravi bought groceries worth 300 rupees on credit today',
      existingCustomers
    );

    assert.equal(parsed.intent, 'RECORD_TRANSACTION');
    assert.equal(parsed.customerName, 'Ravi');
    assert.equal(parsed.amount, 300);
    assert.equal(parsed.type, 'CREDIT');
    assert.match(parsed.description, /groceries/i);
    assert.match(parsed.transactionDate, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(parsed.parserSource, 'local-fallback');
  });

  it('extracts English payment transaction', () => {
    const parsed = parseCommandLocally('Ravi paid 200 rupees', existingCustomers);

    assert.equal(parsed.intent, 'RECORD_TRANSACTION');
    assert.equal(parsed.customerName, 'Ravi');
    assert.equal(parsed.amount, 200);
    assert.equal(parsed.type, 'PAYMENT');
  });

  it('supports Tamil credit and payment commands', () => {
    const credit = parseCommandLocally('ரவி 300 ரூபாய் மளிகை கடன் வாங்கினார்', existingCustomers);
    assert.equal(credit.intent, 'RECORD_TRANSACTION');
    assert.equal(credit.amount, 300);
    assert.equal(credit.type, 'CREDIT');

    const payment = parseCommandLocally('ரவி 200 ரூபாய் கொடுத்தார்', existingCustomers);
    assert.equal(payment.intent, 'RECORD_TRANSACTION');
    assert.equal(payment.amount, 200);
    assert.equal(payment.type, 'PAYMENT');
  });

  it('detects all voice enquiry intents accurately', () => {
    const balance = parseCommandLocally('How much does Ravi owe me?', existingCustomers);
    assert.equal(balance.intent, 'BALANCE_ENQUIRY');
    assert.equal(balance.customerName, 'Ravi');

    const total = parseCommandLocally('Show my total outstanding.', existingCustomers);
    assert.equal(total.intent, 'TOTAL_OUTSTANDING');

    const paid = parseCommandLocally('How much did Ravi pay?', existingCustomers);
    assert.equal(paid.intent, 'CUSTOMER_PAYMENTS');
    assert.equal(paid.customerName, 'Ravi');

    const today = parseCommandLocally("Show today's credit transactions.", existingCustomers);
    assert.equal(today.intent, 'TODAY_CREDITS');
  });

  it('returns UNKNOWN for empty or amount-less invalid commands', () => {
    const empty = parseCommandLocally('   ', existingCustomers);
    assert.equal(empty.intent, 'UNKNOWN');

    const noAmount = parseCommandLocally('Ravi bought groceries on credit', existingCustomers);
    assert.equal(noAmount.intent, 'UNKNOWN');
  });

  it('works via parseVoiceCommand without GEMINI_API_KEY', async () => {
    const previousKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const result = await parseVoiceCommand(
      'Meena took rice and oil for 450 on udhaar',
      existingCustomers
    );

    assert.equal(result.intent, 'RECORD_TRANSACTION');
    assert.equal(result.customerName, 'Meena');
    assert.equal(result.amount, 450);
    assert.equal(result.type, 'CREDIT');
    assert.equal(result.parserSource, 'local-fallback');

    if (previousKey !== undefined) {
      process.env.GEMINI_API_KEY = previousKey;
    }
  });
});
