# Power BI UI Building Guide

This document walks you through constructing the **Healthcare Claims & Patient Insights Dashboard** in Power BI Desktop using the synthetic dataset and the design mock‑ups we generated.

---
## 1. Load the Dataset
1. Open **Power BI Desktop**.
2. Click **Get Data → Text/CSV**.
3. Browse to `a:/US Health Care/dataset/healthcare_claims.csv` and click **Open**.
4. In the preview window click **Load** (or **Transform Data** if you want to inspect the data first).

---
## 2. Data Cleaning (Power Query)
If you loaded the data directly, Power BI will open the **Power Query Editor**. Follow the steps from the README:
- Promote the first row as headers.
- Change column types:
  - `PatientID` – Text
  - `Age` – Whole Number
  - `Gender`, `State`, `Disease`, `Hospital`, `Outcome` – Text
  - `AdmissionDate`, `DischargeDate` – Date
  - `TreatmentCost`, `InsuranceCovered` – Decimal Number
- Remove rows where `PatientID` is null.
- Add a custom column **StayDuration** with the formula:
  ```m
  Duration.Days([DischargeDate] - [AdmissionDate])
  ```
- Trim whitespace on all text columns (`Text.Trim`).
- Click **Close & Apply**.

---
## 3. Create the Star Schema
1. In the **Model** view, duplicate the fact table into separate dimension tables.
2. **Patient_Dim** – keep columns `PatientID`, `Age`, `Gender`, `State`.
3. **Disease_Dim** – keep columns `Disease` (rename to `DiseaseName`).
4. **Hospital_Dim** – keep columns `Hospital` (rename to `HospitalName`).
5. **Date_Dim** – create a new table using `CALENDARAUTO()` or manually extract `Year`, `Month`, `Day` from `AdmissionDate`.
6. Set **Primary Keys** on each dimension (e.g., `PatientID`).
7. Create **Relationships** (one‑to‑many) from each dimension to the fact table `Patient_Claims` on the matching column.
8. Mark the dimension tables as **Hide in Report View** (right‑click → Hide in report view).

---
## 4. Add DAX Measures
Create a **New Measure** in the **Patient_Claims** table for each of the formulas from the README:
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
These measures will power the KPI cards and visualizations.

---
## 5. Build Dashboard Pages (follow the mock‑ups)
### Page 1 – Overview
- **KPI Cards**: Drag the measures `Total Patients`, `Total Cost`, `Recovery Rate`, `Average Cost` onto **Card** visuals.
- **Disease Frequency Bar**: Visual → **Stacked Column Chart** → Axis = `Disease`; Values = `COUNT(PatientID)`.
- **Monthly Cost Trend**: Visual → **Line Chart** → Axis = `Date_Dim[Month]`; Values = `Total Cost`.
- **Patients by State Map**: Visual → **Filled Map** → Location = `State`; Size = `COUNT(PatientID)`.
- Arrange according to the **Overview mock‑up** image:
  ![Overview Mock‑up](file:///C:/Users/97798/.gemini/antigravity-ide/brain/c1832d4e-63cb-4b9b-af86-40fe3f469ad9/overview_mockup_1781681863442.png)

### Page 2 – Cost Analysis
- **Cost by Disease**: Stacked Bar → Axis = `Disease`; Value = `Total Cost`.
- **Cost by Hospital**: Column Chart → Axis = `Hospital`; Value = `Total Cost`.
- **Insurance vs Out‑of‑Pocket**: Stacked Column → Axis = `Hospital`; Values = `Insurance Covered` and `Total Cost - Insurance Covered`.
- Refer to the **Cost mock‑up** image:
  ![Cost Mock‑up](file:///C:/Users/97798/.gemini/antigravity-ide/brain/c1832d4e-63cb-4b9b-af86-40fe3f469ad9/cost_mockup_1781681885732.png)

### Page 3 – Patient Insights
- **Age Distribution**: Histogram (Visual → **Histogram**) → Values = `Age`.
- **Gender Split**: Pie Chart → Legend = `Gender`; Values = `COUNT(PatientID)`.
- **Outcome Breakdown**: Donut Chart → Legend = `Outcome`; Values = `COUNT(PatientID)`.
- Use the **Patient Insights mock‑up** image:
  ![Patient Insights Mock‑up](file:///C:/Users/97798/.gemini/antigravity-ide/brain/c1832d4e-63cb-4b9b-af86-40fe3f469ad9/patient_insights_mockup_1781682111447.png)

---
## 6. Add Interactivity (Slicers)
1. Insert a **Slicer** visual for each of the following fields:
   - `State`
   - `Disease`
   - `Hospital`
   - `Gender`
2. Set the slicer orientation to **Horizontal** for a compact layout.
3. Ensure **Edit Interactions** is set so slicers filter all visuals on all pages.

---
## 7. Polish & Publish
- Apply a **Dark Theme** (View → Themes → Dark).
- Use the **Format** pane to add subtle **shadows**, **rounded corners**, and **gradient fills** for a premium look.
- Test responsiveness by resizing the canvas – visuals should adapt gracefully.
- Save the report as `Healthcare_Analytics.pbix` in the project folder.

---
## 8. Deliverables
- `Healthcare_Analytics.pbix` (Power BI file).
- This **UI Building Guide** (`ui_building.md`).
- All mock‑up PNGs and the synthetic dataset.

You can now open Power BI Desktop and start constructing the dashboard following the steps above. Let me know if you encounter any issues or need further assistance (e.g., troubleshooting a visual, exporting the PBIX, or adding additional slicers).
