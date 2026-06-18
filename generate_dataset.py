import csv, random, uuid, datetime, webbrowser, os, json
from pathlib import Path

# Resolve paths relative to the script's location
script_dir = Path(__file__).parent.resolve()
dataset_dir = script_dir / 'dataset'
dataset_dir.mkdir(parents=True, exist_ok=True)

csv_path = dataset_dir / 'healthcare_claims.csv'
js_path = dataset_dir / 'healthcare_claims.js'
html_path = script_dir / 'index.html'

states = ['CA','TX','FL','NY','IL']
diseases = ['Diabetes','Hypertension','Asthma','Chronic Obstructive Pulmonary Disease','Heart Disease','Flu']
hospitals = ['General Hospital','Mercy Medical Center','County Hospital','City Health Center','Regional Medical Center']
genders = ['M','F']
outcomes = ['Recovered','Improved','Deceased']

start_date = datetime.date(2023,1,1)
rows = []
for i in range(1000):
    patient_id = f'P{str(i+1).zfill(4)}'
    age = random.randint(0,90)
    gender = random.choice(genders)
    state = random.choice(states)
    disease = random.choice(diseases)
    hospital = random.choice(hospitals)
    admission = start_date + datetime.timedelta(days=random.randint(0,730))
    stay_days = random.randint(1,15)
    discharge = admission + datetime.timedelta(days=stay_days)
    cost = round(random.lognormvariate(8.5,0.8),2)  # rough cost
    insurance = round(cost * random.uniform(0.5,0.9),2)
    outcome = random.choices(outcomes, weights=[0.8,0.15,0.05])[0]
    rows.append([patient_id, age, gender, state, disease, hospital, admission.isoformat(), discharge.isoformat(), cost, insurance, outcome])

# Write CSV
with open(csv_path, 'w', newline='') as f:
    writer = csv.writer(f)
    writer.writerow(['PatientID','Age','Gender','State','Disease','Hospital','AdmissionDate','DischargeDate','TreatmentCost','InsuranceCovered','Outcome'])
    writer.writerows(rows)

# Write JS file to bypass file:// scheme CORS issues in browser
keys = ['PatientID','Age','Gender','State','Disease','Hospital','AdmissionDate','DischargeDate','TreatmentCost','InsuranceCovered','Outcome']
data_dicts = [dict(zip(keys, r)) for r in rows]
with open(js_path, 'w') as f:
    f.write(f"window.healthcareData = {json.dumps(data_dicts)};")

print(f"Generated {len(rows)} rows to {csv_path.name} and {js_path.name}")

# Open via correct URI format to handle spaces and backslashes on Windows
target_uri = html_path.as_uri()
print(f"Opening browser at: {target_uri}")
webbrowser.open(target_uri)
