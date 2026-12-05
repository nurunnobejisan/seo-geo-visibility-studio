# Semrush Organic Positions Transformation Mapping (Step 1)

## 1. File Naming Contract
- **Input Pattern:** `*organic.positions*.{xlsx,csv}` or Semrush Organic Research Positions export
- **Output Pattern:** `{Selected Property Name} - Organic Positions.xlsx`
- **Example:** `Residence Inn by Marriott Houston Westchase on Westheimer - Organic Positions.xlsx`

## 2. Filtering & Business Rules
1. **Required Fields:** `Keyword` and current `Position` (ranking). Optional: `Previous position`, `Search Volume`, `CPC`, `URL`, `Traffic`, `Traffic (%)`, `Keyword Difficulty`.
2. **Ranking Gain Calculation:**
   - If `Previous position` is present and numeric (> 0), `Position Gain = Previous position - Position` (positive means ranking improved).
   - If a keyword is newly ranked (no previous position, or marked `New`), label `Status = "New"`, otherwise `"Improved"`, `"Steady"`, or `"Declined"`.
3. **Slide 2 Top Gained Keywords Selection:**
   - Select top 8–11 gained keywords (prioritize highest positive `Position Gain`, tie-broken by `Search Volume` DESC, then lowest `Position` ASC).
   - Never fabricate search volumes or previous positions; missing optional columns remain blank.

## 3. Workbook Tabs & Column Layout
- **Tab 1: `Organic Positions`** — `Keyword`, `Ranking`, `Previous Ranking`, `Position Gain`, `Search Volume`, `Traffic`, `URL`, `Status`. Sorted by `Position Gain` DESC (nulls last), `Ranking` ASC.
- **Tab 2: `Slide 2 Summary`** — Property Name, Total Tracked Keywords, Improved Keywords Count, Top 10 Keywords Count, Top 8–11 Gained Keywords table ready for Slide 2.
