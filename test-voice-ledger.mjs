import { parseVoiceLedgerCommand } from './client/src/utils/voiceLedgerParser.ts';

const mockCustomers = [
  { customer_id: 'cust_1', name: 'Ramesh Kumar', phone: '9876543210' },
  { customer_id: 'cust_2', name: 'Suresh Patel', phone: '9123456789' },
  { customer_id: 'cust_3', name: 'Pooja Sharma', phone: '9898989898' },
  { customer_id: 'cust_4', name: 'Gupta Ji', phone: '9988776655' }
];

console.log('🚀 TESTING LOCOGRO VOICE UDHAAR KHATA PARSER...\n');

const testCases = [
  {
    input: "Ramesh ko paanch sau rupaye diye 5kg atta ke",
    expectedType: 'DEBIT',
    expectedAmount: 500,
    expectedCustomer: 'Ramesh Kumar'
  },
  {
    input: "Suresh se 200 rupaye mile cash jama",
    expectedType: 'CREDIT',
    expectedAmount: 200,
    expectedCustomer: 'Suresh Patel'
  },
  {
    input: "Gupta ji ko 1000 rupaye udhar diya",
    expectedType: 'DEBIT',
    expectedAmount: 1000,
    expectedCustomer: 'Gupta Ji'
  },
  {
    input: "Pooja ne 350 rupaye jama kiye PhonePe se",
    expectedType: 'CREDIT',
    expectedAmount: 350,
    expectedCustomer: 'Pooja Sharma'
  },
  {
    input: "500 rupaye udhar diye 2 packet tel",
    expectedType: 'DEBIT',
    expectedAmount: 500
  },
  {
    input: "Aap diye 450 rupaye rashan",
    expectedType: 'DEBIT',
    expectedAmount: 450
  },
  {
    input: "Aap paye 200 rupaye cash",
    expectedType: 'CREDIT',
    expectedAmount: 200
  },
  {
    input: "Debit 300 for mustard oil",
    expectedType: 'DEBIT',
    expectedAmount: 300
  },
  {
    input: "Credit 500 received via UPI",
    expectedType: 'CREDIT',
    expectedAmount: 500
  }
];

let passed = 0;
testCases.forEach((tc, idx) => {
  const result = parseVoiceLedgerCommand(tc.input, mockCustomers);
  const typeOk = result.type === tc.expectedType;
  const amountOk = result.amount === tc.expectedAmount;
  const custOk = !tc.expectedCustomer || (result.matchedCustomer && result.matchedCustomer.name === tc.expectedCustomer);

  if (typeOk && amountOk && custOk) {
    console.log(`✅ Test ${idx + 1} Passed: "${tc.input}"`);
    console.log(`   Type: ${result.type} | Amount: ₹${result.amount} | Customer: ${result.matchedCustomer?.name || 'Current'} | Desc: "${result.description}" (Confidence: ${result.confidence}%)\n`);
    passed++;
  } else {
    console.error(`❌ Test ${idx + 1} Failed: "${tc.input}"`);
    console.error(`   Got: Type=${result.type}, Amount=${result.amount}, Cust=${result.matchedCustomer?.name}, Desc=${result.description}`);
    console.error(`   Expected: Type=${tc.expectedType}, Amount=${tc.expectedAmount}, Cust=${tc.expectedCustomer}\n`);
  }
});

console.log(`\nResults: ${passed} / ${testCases.length} tests passed.`);
