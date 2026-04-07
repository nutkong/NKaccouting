# Bank Statement Extraction Pipeline (Apps Script)

This is a local baseline codebase for a completely script-driven (No AI, No API) PDF extraction pipeline.
It extracts bank statements from PDFs and imports them into a Google Spreadsheet.

## Architecture
- Runs as a Google Apps Script Macro attached to a Google Spreadsheet.
- When triggered, it converts PDFs in an `INPUT` folder into Google Docs temporarily (using Google Drive OCR built-in), extracts the text, and applies Regular Expressions to extract the rows.
- The rows are then appended to the spreadsheet, and the processed PDFs are moved to an `ARCHIVE` folder.
- Supports **Kasikornbank** and **Krungsri** e-statements.

## Deployment Instructions

### Prerequisites
1. Ensure you have Node.js installed.
2. Install dependencies locally by running: `npm install`
3. Install `clasp` globally if you haven't: `npm install -g @google/clasp`
4. Login to your Google account: `clasp login`

### Setup a New Account/Client
1. In the target Google Drive, create a new Google Spreadsheet.
2. Go to **Extensions > Apps Script** in the spreadsheet to create a new Apps Script project.
3. Note the Script ID (found in Project Settings > Script ID).
4. In this repository, create a `.clasp.json` file pointing to that script and setting the root directory to `src`:
   ```json
   {
     "scriptId": "YOUR_SCRIPT_ID_HERE",
     "rootDir": "/Users/YOUR_PATH/ACCOUNTING_2026/src"
   }
   ```
5. Run `clasp push` to push the code to the script.
6. Open the Google Spreadsheet. A new menu **"ETL Pipeline"** will appear.
7. Create a folder named `INPUT` in the exact **same folder** where the Google Spreadsheet is located.
8. Drop `kbank` or `krungsri` PDFs into the `INPUT` folder.
9. Click **ETL Pipeline > Process Bank Statements**.
   - Note: The first run will ask for authorization to access Drive and Sheets. Allow it.

### Adding New Banks
To add support for a new bank, create a new parsing function in `src/Parsers.ts` and add a detection condition in `src/DriveService.ts`.