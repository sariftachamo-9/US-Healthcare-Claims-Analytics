<<<<<<< HEAD
# US-Healthcare-Claims-Analytics
This project simple explain about "US Healthcare Claims Analytics" using the random data of the people's living inside  CA ,FL, IL, NY, TX in the US
=======
# Mini US Healthcare Analytics Project – Quick Start Guide

## Overview
This guide walks you through building a portfolio‑grade Power BI dashboard using a synthetic healthcare claims dataset.

---
### 1. Dataset
- **File:** `a:/US Health Care/dataset/healthcare_claims.csv`
- **Rows:** 1,000 (generated automatically)
- **Columns:**
  | Field            | Type   |
  |------------------|--------|
  | PatientID        | String |
  | Age              | Number |
  | Gender           | Text   |
  | State            | Text   |
  | Disease          | Text   |
  | Hospital         | Text   |
  | AdmissionDate    | Date   |
  | DischargeDate    | Date   |
  | TreatmentCost    | Number |
  | InsuranceCovered | Number |
  | Outcome          | Text   |

---
### 2. Power Query – Data Cleaning
1. **Open Power BI Desktop** → `Get Data → Text/CSV` → select `healthcare_claims.csv`.
2. In the **Power Query Editor**:
   - Promote first row as headers.
   - Change data types: `PatientID` (text), `Age` (whole number), `Gender`/`State`/`Disease`/`Hospital`/`Outcome` (text), dates to **Date**, cost fields to **Decimal Number**.
   - Remove rows where `PatientID` is null.
   - Add a custom column **StayDuration**:
     ```m
     Duration.Days([DischargeDate] - [AdmissionDate])
     ```
   - Trim whitespace on text columns (`Text.Trim`).
3. Click **Close & Apply**.

---
### 3. Data Model (Star Schema)
1. In the **Model** view, create the following tables (you can copy the CSV rows into separate queries):
   - **Fact:** `Patient_Claims` (all columns except the dimension keys).
   - **Dimensions:** `Patient_Dim`, `Disease_Dim`, `Hospital_Dim`, `Date_Dim`.
2. Create relationships (one‑to‑many) from each dimension table to the fact table on the appropriate key (e.g., `Patient_Dim[PatientID] → Patient_Claims[PatientID]`).
3. Mark dimension tables as **“Hide in Report View”** if you don’t need them directly.

---
### 4. DAX Measures
Copy the following DAX formulas into a new **Measures** table:

```DAX
Total Patients = COUNT('Patient_Claims'[PatientID])

Total Cost = SUM('Patient_Claims'[TreatmentCost])

Average Cost = AVERAGE('Patient_Claims'[TreatmentCost])

Recovery Rate = DIVIDE(
    CALCULATE(COUNTROWS('Patient_Claims'), 'Patient_Claims'[Outcome] = "Recovered"),
    COUNTROWS('Patient_Claims')
)

Avg Stay = AVERAGEX(
    'Patient_Claims',
    DATEDIFF('Patient_Claims'[AdmissionDate], 'Patient_Claims'[DischargeDate], DAY)
)

Cost per Disease = CALCULATE([Total Cost], ALLEXCEPT('Patient_Claims', 'Patient_Claims'[Disease]))

Cost per Hospital = CALCULATE([Total Cost], ALLEXCEPT('Patient_Claims', 'Patient_Claims'[Hospital]))

Insurance Coverage % = DIVIDE(SUM('Patient_Claims'[InsuranceCovered]), [Total Cost])
```

---
### 5. Dashboard Layout (see mock‑up images)
#### Page 1 – Overview
- KPI cards: **Total Patients**, **Total Cost**, **Recovery Rate**, **Average Cost**.
- Bar chart: Disease Frequency.
- Line chart: Monthly Cost Trend.
- Map visual: Patients by State.

#### Page 2 – Cost Analysis
- Stacked bar: Cost by Disease.
- Column chart: Cost by Hospital.
- Stacked bar: Insurance Covered vs Out‑of‑Pocket.

#### Page 3 – Patient Insights
- Histogram: Age Distribution.
- Pie chart: Gender Split.
- Donut chart: Outcome Breakdown.

---
### 6. Interactivity
Add **Slicers** for **State**, **Disease**, **Hospital**, and **Gender**. Set visual interactions so slicers filter all pages.

---
### 7. Final Checks
- Verify that each visual updates when a slicer is changed.
- Ensure the report loads in under 5 seconds (dataset < 10 k rows).
- Export the PBIX file and include it in your portfolio.

---
## Deliverables
- `healthcare_claims.csv` – synthetic dataset (1,000 rows).
- `README.md` – this step‑by‑step guide.
- Mock‑up PNGs for the three dashboard pages (found in the same folder).

Enjoy building your analytics dashboard!
>>>>>>> 74674a3 (Initialize project with full dashboard and dataset)
