function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('ETL Pipeline')
    .addItem('Process Bank Statements', 'processBankStatements')
    .addToUi();
}

function processBankStatements() {
  const ui = SpreadsheetApp.getUi();
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    ui.alert('Processing started. This might take a few minutes. Check execution logs if it seems stuck.');
    
    const transactions = processInputFolder();
    
    if (!transactions || transactions.length === 0) {
      SpreadsheetApp.getUi().alert('No transactions found or no new PDFs to process.');
      return;
    }
    
    const rows = transactions.map(t => [
      t.date,
      t.description,
      t.debit,
      t.credit,
      t.balance,
      t.currency,
      t.source
    ]);
    
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Date', 'Description', 'Debit', 'Credit', 'Balance', 'Currency', 'Source']);
      // Bold header
      sheet.getRange(1, 1, 1, 7).setFontWeight('bold');
    }
    
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    
    SpreadsheetApp.getUi().alert(`Successfully extracted and appended ${transactions.length} transactions.`);
    
  } catch (error: any) {
    SpreadsheetApp.getUi().alert(`Error: ${error.message}`);
  }
}
