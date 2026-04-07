function parseNumber(str: string): number {
  if (!str) return 0;
  return parseFloat(str.replace(/,/g, ''));
}

function convertDateKBank(dateStr: string): string {
  // 01-01-26 -> 2026-01-01
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    let year = parts[2];
    if (year.length === 2) {
      year = '20' + year;
    }
    return `${year}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
}

function convertDateKrungsri(dateStr: string): string {
  // 02/01/2026 -> 2026-01-02
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
}

function determineDebitOrCredit(amount: number, currentBalance: number, previousBalance: number | null, desc: string): { debit: number | null, credit: number | null } {
  if (previousBalance !== null) {
    const diff = currentBalance - previousBalance;
    // Give a small epsilon for float comparison
    if (Math.abs(Math.abs(diff) - amount) < 0.01) {
      if (diff < 0) return { debit: amount, credit: null };
      else return { debit: null, credit: amount };
    }
  }
  
  // Fallback to description analysis
  const d = desc.toLowerCase();
  if (d.includes('deposit') || d.includes('receive') || d.includes('refund')) {
    return { debit: null, credit: amount };
  } else if (d.includes('withdraw') || d.includes('payment') || d.includes('debit') || d.includes('fee')) {
    return { debit: amount, credit: null };
  }
  
  // If we can't tell, just return debit as default (since most transactions are spending)
  return { debit: amount, credit: null };
}

function parseKBankStatement(rawText: string): Transaction[] {
  const transactions: Transaction[] = [];
  const lines = rawText.split('\n');
  
  // Regex: "04-01-26 13:12 Transfer Deposit 2,000.00 2,265.78 Internet/Mobile"
  const regex = /^(\d{2}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s+(.*?)\s+([\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s+(.*)$/;
  const initBalRegex = /^(\d{2}-\d{2}-\d{2})\s+Beginning Balance\s+([\d,]+\.\d{2})/;
  
  let previousBalance: number | null = null;

  for (const line of lines) {
    const initMatch = line.match(initBalRegex);
    if (initMatch) {
      previousBalance = parseNumber(initMatch[2]);
      continue;
    }

    const match = line.match(regex);
    if (match) {
      const dateStr = match[1];
      const desc = match[3].trim();
      const amount = parseNumber(match[4]);
      const balance = parseNumber(match[5]);
      
      const { debit, credit } = determineDebitOrCredit(amount, balance, previousBalance, desc);
      
      transactions.push({
        date: convertDateKBank(dateStr),
        description: desc,
        debit: debit,
        credit: credit,
        balance: balance,
        currency: 'THB',
        source: 'bank_statement'
      });
      
      previousBalance = balance;
    }
  }
  
  return transactions;
}

function parseKrungsriStatement(rawText: string): Transaction[] {
  const transactions: Transaction[] = [];
  const lines = rawText.split('\n');
  
  // Regex: "02/01/2026 13:49:32 Transfer Promp... 1,200.00 148,904.42 MOBILE"
  const regex = /^(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2}:\d{2})\s+(.*?)\s+([\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s+(.*)$/;
  // Krungsri has Deposit as an exception sometimes: "28/01/2026 02:40:31 Deposit 1,800.00 130,937.42 ACH"
  const noDescRegex = /^(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2}:\d{2})\s+([\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s+(.*)$/;

  let previousBalance: number | null = null;

  for (const line of lines) {
    const match = line.match(regex);
    if (match) {
      const dateStr = match[1];
      const desc = match[3].trim();
      const amount = parseNumber(match[4]);
      const balance = parseNumber(match[5]);
      
      const { debit, credit } = determineDebitOrCredit(amount, balance, previousBalance, desc);
      
      transactions.push({
        date: convertDateKrungsri(dateStr),
        description: desc,
        debit: debit,
        credit: credit,
        balance: balance,
        currency: 'THB',
        source: 'bank_statement'
      });
      
      previousBalance = balance;
    } else {
      // Check the edge case where description is empty or missing (e.g. "Deposit")
      // We will match it broadly
      const m2 = line.match(/^(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2}:\d{2})\s+([a-zA-Z\s]+?)\s+([\d,]+\.\d{2})\s+([\d,]+\.\d{2})/);
      if (m2) {
          const dateStr = m2[1];
          const desc = m2[3].trim();
          const amount = parseNumber(m2[4]);
          const balance = parseNumber(m2[5]);
          const { debit, credit } = determineDebitOrCredit(amount, balance, previousBalance, desc);
          
          transactions.push({
            date: convertDateKrungsri(dateStr),
            description: desc,
            debit: debit,
            credit: credit,
            balance: balance,
            currency: 'THB',
            source: 'bank_statement'
          });
          previousBalance = balance;
      }
    }
  }
  
  return transactions;
}