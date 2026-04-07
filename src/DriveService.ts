interface Transaction {
  date: string | null;
  description: string | null;
  debit: number | null;
  credit: number | null;
  balance: number | null;
  currency: string;
  source: string;
}

function processInputFolder(): Transaction[] {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const file = DriveApp.getFileById(ss.getId());
  const parents = file.getParents();
  if (!parents.hasNext()) {
    throw new Error('Spreadsheet has no parent folder.');
  }
  const parentFolder = parents.next();
  
  const folders = parentFolder.getFoldersByName('INPUT');
  if (!folders.hasNext()) {
    throw new Error('INPUT folder not found in the same location as the Spreadsheet.');
  }
  const inputFolder = folders.next();
  
  const archiveIterator = parentFolder.getFoldersByName('ARCHIVE');
  const archiveFolder = archiveIterator.hasNext() ? archiveIterator.next() : parentFolder.createFolder('ARCHIVE');

  const pdfs = inputFolder.getFilesByType(MimeType.PDF);
  let allTransactions: Transaction[] = [];

  while (pdfs.hasNext()) {
    const pdf = pdfs.next();
    const rawText = convertPdfToText(pdf.getId());
    
    if (rawText) {
      let transactions: Transaction[] = [];
      const textLower = rawText.toLowerCase();
      if (textLower.includes('kasikornbank') || textLower.includes('k plus') || textLower.includes('kbpdf')) {
        transactions = parseKBankStatement(rawText);
      } else if (textLower.includes('krungsri') || textLower.includes('ayudhya')) {
        transactions = parseKrungsriStatement(rawText);
      } else {
        Logger.log('Unknown bank format for file: ' + pdf.getName());
      }
      
      allTransactions = allTransactions.concat(transactions);
    }
    
    // Move to ARCHIVE
    pdf.moveTo(archiveFolder);
  }
  
  return allTransactions;
}

function convertPdfToText(fileId: string): string | null {
  try {
    const blob = DriveApp.getFileById(fileId).getBlob();
    
    const resource: any = {
      title: 'Temp_Converted_Doc',
      mimeType: MimeType.GOOGLE_DOCS
    };
    
    // Using Drive Advanced Service v2 API: Drive.Files.insert
    const docFile = (Drive as any).Files.insert(resource, blob, { ocr: true, ocrLanguage: 'th' });
    
    const doc = DocumentApp.openById(docFile.id);
    const text = doc.getBody().getText();
    
    // Cleanup temporary doc
    (Drive as any).Files.trash(docFile.id);
    
    return text;
  } catch (e: any) {
    Logger.log('Error converting PDF: ' + e.message);
    throw new Error('PDF Conversion failed. Please ensure Drive Advanced Service is enabled.');
  }
}