// app.js - ES Module for US Healthcare Claims Analytics Dashboard

// Global State
let rawData = [];
let filteredData = [];
const activeFilters = {
  State: new Set(),
  Disease: new Set(),
  Hospital: new Set(),
  Gender: new Set()
};

// Chart.js global configurations for premium look
if (typeof Chart !== 'undefined') {
  Chart.defaults.font.family = "'Inter', system-ui, -apple-system, sans-serif";
  Chart.defaults.color = 'rgba(255, 255, 255, 0.7)';
  Chart.defaults.plugins.tooltip.backgroundColor = '#1e293b';
  Chart.defaults.plugins.tooltip.titleColor = '#f8fafc';
  Chart.defaults.plugins.tooltip.bodyColor = '#cbd5e1';
  Chart.defaults.plugins.tooltip.borderColor = 'rgba(255, 255, 255, 0.1)';
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
}

// Keep track of active Chart instances to destroy/update properly
const chartInstances = {};
let leafletMap = null;
let leafletMarkersGroup = null;

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  init();
});

async function init() {
  showLoading(true);
  try {
    if (window.healthcareData) {
      rawData = window.healthcareData.map(item => ({
        ...item,
        AdmissionDate: new Date(item.AdmissionDate),
        DischargeDate: new Date(item.DischargeDate)
      }));
    } else {
      rawData = await parseCSV('./dataset/healthcare_claims.csv');
    }
    filteredData = [...rawData];
    
    // Build initial filters UI
    initDropdownFilters();
    
    // Setup and render visuals
    initKPIs();
    initCharts();
    initLeafletMap();
    
    // Bind all user events
    bindInteractionEvents();
  } catch (error) {
    console.error('Initialization error:', error);
  } finally {
    showLoading(false);
  }
}

// Helpers
function showLoading(visible) {
  const overlay = document.getElementById('loadingOverlay');
  if (visible) {
    overlay.classList.remove('hidden');
  } else {
    overlay.classList.add('hidden');
  }
}

function parseCSV(url) {
  return new Promise((resolve, reject) => {
    Papa.parse(url, {
      download: true,
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors && results.errors.length > 0) {
          reject(results.errors);
        } else {
          // Date Conversion
          const processed = results.data.map(item => ({
            ...item,
            AdmissionDate: new Date(item.AdmissionDate),
            DischargeDate: new Date(item.DischargeDate)
          }));
          resolve(processed);
        }
      },
      error: (error) => {
        reject(error);
      }
    });
  });
}

// ----------------------------------------------------
// Custom Dropdown Slicer Setup
// ----------------------------------------------------
function initDropdownFilters() {
  const categories = {
    State: { selectId: 'stateOptions', dropdown: 'stateDropdown' },
    Disease: { selectId: 'diseaseOptions', dropdown: 'diseaseDropdown' },
    Hospital: { selectId: 'hospitalOptions', dropdown: 'hospitalDropdown' },
    Gender: { selectId: 'genderOptions', dropdown: 'genderDropdown' }
  };

  Object.entries(categories).forEach(([key, config]) => {
    // Get unique sorted values
    const uniqueValues = [...new Set(rawData.map(row => row[key]))]
      .filter(val => val !== null && val !== undefined && val !== '')
      .sort();

    const optionContainer = document.getElementById(config.selectId);
    optionContainer.innerHTML = '';

    // Render checkbox options
    uniqueValues.forEach(value => {
      const optionEl = document.createElement('div');
      optionEl.className = 'dropdown-option';
      optionEl.innerHTML = `
        <input type="checkbox" value="${value}" id="filter-${key}-${value}">
        <label for="filter-${key}-${value}">${value}</label>
      `;
      optionContainer.appendChild(optionEl);
    });

    // Handle check/uncheck within menu
    optionContainer.addEventListener('change', (e) => {
      if (e.target.tagName === 'INPUT') {
        const val = e.target.value;
        if (e.target.checked) {
          activeFilters[key].add(val);
        } else {
          activeFilters[key].delete(val);
        }
        updateDropdownLabel(key, config.dropdown);
        applyFilters();
      }
    });

    // Select All / Clear All buttons
    const dropdownMenu = optionContainer.parentElement;
    const selectAllBtn = dropdownMenu.querySelector('.select-all-btn');
    const clearAllBtn = dropdownMenu.querySelector('.clear-all-btn');

    selectAllBtn.addEventListener('click', () => {
      const inputs = optionContainer.querySelectorAll('input');
      inputs.forEach(input => {
        input.checked = true;
        activeFilters[key].add(input.value);
      });
      updateDropdownLabel(key, config.dropdown);
      applyFilters();
    });

    clearAllBtn.addEventListener('click', () => {
      const inputs = optionContainer.querySelectorAll('input');
      inputs.forEach(input => {
        input.checked = false;
        activeFilters[key].delete(input.value);
      });
      updateDropdownLabel(key, config.dropdown);
      applyFilters();
    });
  });
}

function updateDropdownLabel(key, dropdownId) {
  const dropdown = document.getElementById(dropdownId);
  const triggerVal = dropdown.querySelector('.trigger-value');
  const size = activeFilters[key].size;
  const total = [...new Set(rawData.map(row => row[key]))].length;

  if (size === 0 || size === total) {
    triggerVal.textContent = 'All';
  } else if (size === 1) {
    triggerVal.textContent = [...activeFilters[key]][0];
  } else {
    triggerVal.textContent = `${size} selected`;
  }
}

function applyFilters() {
  filteredData = rawData.filter(row => {
    const stateMatch = activeFilters.State.size === 0 || activeFilters.State.has(row.State);
    const diseaseMatch = activeFilters.Disease.size === 0 || activeFilters.Disease.has(row.Disease);
    const hospitalMatch = activeFilters.Hospital.size === 0 || activeFilters.Hospital.has(row.Hospital);
    const genderMatch = activeFilters.Gender.size === 0 || activeFilters.Gender.has(row.Gender);
    return stateMatch && diseaseMatch && hospitalMatch && genderMatch;
  });

  updateKPIs();
  updateCharts();
  updateLeafletMap();
}

function resetAllFilters() {
  Object.keys(activeFilters).forEach(key => activeFilters[key].clear());
  
  // Uncheck all checkboxes
  document.querySelectorAll('.dropdown-options input[type="checkbox"]').forEach(cb => {
    cb.checked = false;
  });

  // Reset dropdown labels
  updateDropdownLabel('State', 'stateDropdown');
  updateDropdownLabel('Disease', 'diseaseDropdown');
  updateDropdownLabel('Hospital', 'hospitalDropdown');
  updateDropdownLabel('Gender', 'genderDropdown');

  applyFilters();
}

// ----------------------------------------------------
// UI Events & Toggle Actions
// ----------------------------------------------------
function bindInteractionEvents() {
  // Toggle Dropdown menus
  const triggers = document.querySelectorAll('.dropdown-trigger');
  triggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const parent = trigger.parentElement;
      const isOpen = parent.classList.contains('open');
      
      // Close all dropdowns first
      document.querySelectorAll('.custom-dropdown').forEach(d => d.classList.remove('open'));
      
      if (!isOpen) {
        parent.classList.add('open');
      }
    });
  });

  // Close dropdowns on outside clicks
  document.addEventListener('click', () => {
    document.querySelectorAll('.custom-dropdown').forEach(d => d.classList.remove('open'));
  });

  // Reset Filters Button
  document.getElementById('resetFiltersBtn').addEventListener('click', resetAllFilters);

  // Script Modal Viewer Toggle
  const showScriptBtn = document.getElementById('showScriptBtn');
  const scriptModal = document.getElementById('scriptModal');
  const closeModal = document.getElementById('closeModal');
  const scriptContent = document.getElementById('scriptContent');

  showScriptBtn.addEventListener('click', async () => {
    try {
      const response = await fetch('generate_dataset.py');
      if (response.ok) {
        const text = await response.text();
        scriptContent.textContent = text;
        scriptModal.classList.remove('hidden');
      } else {
        scriptContent.textContent = 'Could not load script. Check if generate_dataset.py exists.';
        scriptModal.classList.remove('hidden');
      }
    } catch (e) {
      console.error(e);
      scriptContent.textContent = 'Failed to load script.';
      scriptModal.classList.remove('hidden');
    }
  });

  closeModal.addEventListener('click', () => {
    scriptModal.classList.add('hidden');
  });

  scriptModal.addEventListener('click', (e) => {
    if (e.target === scriptModal) {
      scriptModal.classList.add('hidden');
    }
  });

  // Dark Mode Switcher Toggle
  const darkModeToggle = document.getElementById('darkModeToggle');
  const body = document.body;
  
  // Set default theme state based on CSS config or stored preference
  const isLight = localStorage.getItem('theme') === 'light';
  if (isLight) {
    body.classList.add('light-theme');
    darkModeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    // Update default font colors for Chart.js light mode
    Chart.defaults.color = 'rgba(15, 23, 42, 0.7)';
  } else {
    Chart.defaults.color = 'rgba(255, 255, 255, 0.7)';
  }

  darkModeToggle.addEventListener('click', () => {
    body.classList.toggle('light-theme');
    const hasLight = body.classList.contains('light-theme');
    
    if (hasLight) {
      darkModeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
      localStorage.setItem('theme', 'light');
      Chart.defaults.color = 'rgba(15, 23, 42, 0.7)';
    } else {
      darkModeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
      localStorage.setItem('theme', 'dark');
      Chart.defaults.color = 'rgba(255, 255, 255, 0.7)';
    }

    // Update charts to render text styles nicely for new theme
    Object.values(chartInstances).forEach(chart => {
      chart.options.scales?.x && (chart.options.scales.x.grid.color = hasLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.06)');
      chart.options.scales?.y && (chart.options.scales.y.grid.color = hasLight ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.06)');
      chart.update();
    });
  });
}

// ----------------------------------------------------
// KPI Updates
// ----------------------------------------------------
function initKPIs() {
  updateKPIs();
}

function updateKPIs() {
  const patientVal = document.querySelector('#kpi-patients .kpi-value');
  const costVal = document.querySelector('#kpi-cost .kpi-value');
  const avgCostVal = document.querySelector('#kpi-avg-cost .kpi-value');
  const recoveryVal = document.querySelector('#kpi-recovery .kpi-value');

  const totalPatients = filteredData.length;
  const totalCost = filteredData.reduce((sum, item) => sum + item.TreatmentCost, 0);
  const avgCost = totalPatients > 0 ? totalCost / totalPatients : 0;
  const recoveredPatients = filteredData.filter(item => item.Outcome === 'Recovered').length;
  const recoveryRate = totalPatients > 0 ? (recoveredPatients / totalPatients) * 100 : 0;

  patientVal.textContent = totalPatients.toLocaleString();
  costVal.textContent = `$${totalCost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  avgCostVal.textContent = `$${avgCost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  recoveryVal.textContent = `${recoveryRate.toFixed(1)}%`;
}

// ----------------------------------------------------
// Chart.js Visuals Setup & Dynamic Update
// ----------------------------------------------------
function initCharts() {
  // Chart Colors config
  const tealColor = '#0d9488';
  const amberColor = '#eab308';
  const infoColor = '#3b82f6';
  const successColor = '#22c55e';
  const dangerColor = '#ef4444';

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(255, 255, 255, 0.06)' }
      },
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.06)' },
        beginAtZero: true
      }
    }
  };

  // 1. Disease Frequency Bar Chart
  const diseaseCtx = document.getElementById('diseaseBar').getContext('2d');
  chartInstances.diseaseBar = new Chart(diseaseCtx, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        label: 'Patients',
        backgroundColor: tealColor,
        borderRadius: 4,
        data: []
      }]
    },
    options: {
      ...commonOptions,
      indexAxis: 'y'
    }
  });

  // 2. Monthly claims cost line chart
  const monthlyCostCtx = document.getElementById('monthlyCostLine').getContext('2d');
  chartInstances.monthlyCostLine = new Chart(monthlyCostCtx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Claims Cost',
        borderColor: infoColor,
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        borderWidth: 2,
        tension: 0.3,
        data: []
      }]
    },
    options: {
      ...commonOptions,
      plugins: {
        legend: { display: false }
      }
    }
  });

  // 3. Claims Cost by Disease Bar Chart
  const costDiseaseCtx = document.getElementById('costByDisease').getContext('2d');
  chartInstances.costByDisease = new Chart(costDiseaseCtx, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        label: 'Cost',
        backgroundColor: successColor,
        borderRadius: 4,
        data: []
      }]
    },
    options: commonOptions
  });

  // 4. Cost by Hospital Horizontal Column
  const costHospitalCtx = document.getElementById('costByHospital').getContext('2d');
  chartInstances.costByHospital = new Chart(costHospitalCtx, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        label: 'Claims Cost',
        backgroundColor: amberColor,
        borderRadius: 4,
        data: []
      }]
    },
    options: {
      ...commonOptions,
      indexAxis: 'y'
    }
  });

  // 5. Age distribution histogram (Buckets)
  const ageCtx = document.getElementById('ageHistogram').getContext('2d');
  chartInstances.ageHistogram = new Chart(ageCtx, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        label: 'Patient Count',
        backgroundColor: '#a855f7',
        borderRadius: 4,
        barPercentage: 1.0,
        categoryPercentage: 1.0,
        data: []
      }]
    },
    options: commonOptions
  });

  // 6. Gender Pie Chart
  const genderCtx = document.getElementById('genderPie').getContext('2d');
  chartInstances.genderPie = new Chart(genderCtx, {
    type: 'pie',
    data: {
      labels: ['M', 'F'],
      datasets: [{
        backgroundColor: [infoColor, '#f43f5e'],
        borderWidth: 0,
        data: [0, 0]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'right',
          labels: { boxWidth: 12, padding: 8 }
        }
      }
    }
  });

  // 7. Outcome Donut Chart
  const outcomeCtx = document.getElementById('outcomeDonut').getContext('2d');
  chartInstances.outcomeDonut = new Chart(outcomeCtx, {
    type: 'doughnut',
    data: {
      labels: [],
      datasets: [{
        backgroundColor: [successColor, infoColor, dangerColor],
        borderWidth: 0,
        data: []
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'right',
          labels: { boxWidth: 12, padding: 8 }
        }
      },
      cutout: '65%'
    }
  });

  // Fetch initial data updates
  updateCharts();
}

function updateCharts() {
  // Aggregate Helpers
  const countBy = (data, key) => {
    return data.reduce((acc, cur) => {
      acc[cur[key]] = (acc[cur[key]] || 0) + 1;
      return acc;
    }, {});
  };

  const sumCostBy = (data, key) => {
    return data.reduce((acc, cur) => {
      acc[cur[key]] = (acc[cur[key]] || 0) + cur.TreatmentCost;
      return acc;
    }, {});
  };

  // 1. Update Disease count Bar
  const diseaseCounts = countBy(filteredData, 'Disease');
  chartInstances.diseaseBar.data.labels = Object.keys(diseaseCounts);
  chartInstances.diseaseBar.data.datasets[0].data = Object.values(diseaseCounts);
  chartInstances.diseaseBar.update();

  // 2. Update Monthly Cost line
  const monthlyCosts = {};
  filteredData.forEach(row => {
    if (row.AdmissionDate instanceof Date && !isNaN(row.AdmissionDate)) {
      const monthStr = row.AdmissionDate.toLocaleString('default', { month: 'short', year: 'numeric' });
      monthlyCosts[monthStr] = (monthlyCosts[monthStr] || 0) + row.TreatmentCost;
    }
  });
  chartInstances.monthlyCostLine.data.labels = Object.keys(monthlyCosts);
  chartInstances.monthlyCostLine.data.datasets[0].data = Object.values(monthlyCosts);
  chartInstances.monthlyCostLine.update();

  // 3. Cost by Disease Bar
  const costByDisease = sumCostBy(filteredData, 'Disease');
  chartInstances.costByDisease.data.labels = Object.keys(costByDisease);
  chartInstances.costByDisease.data.datasets[0].data = Object.values(costByDisease);
  chartInstances.costByDisease.update();

  // 4. Cost by Hospital Bar
  const costByHosp = sumCostBy(filteredData, 'Hospital');
  chartInstances.costByHospital.data.labels = Object.keys(costByHosp);
  chartInstances.costByHospital.data.datasets[0].data = Object.values(costByHosp);
  chartInstances.costByHospital.update();

  // 5. Age Buckets Histogram
  const ageBuckets = { '0-19': 0, '20-39': 0, '40-59': 0, '60-79': 0, '80+': 0 };
  filteredData.forEach(row => {
    if (row.Age < 20) ageBuckets['0-19']++;
    else if (row.Age < 40) ageBuckets['20-39']++;
    else if (row.Age < 60) ageBuckets['40-59']++;
    else if (row.Age < 80) ageBuckets['60-79']++;
    else ageBuckets['80+']++;
  });
  chartInstances.ageHistogram.data.labels = Object.keys(ageBuckets);
  chartInstances.ageHistogram.data.datasets[0].data = Object.values(ageBuckets);
  chartInstances.ageHistogram.update();

  // 6. Gender Pie
  const genderCounts = countBy(filteredData, 'Gender');
  chartInstances.genderPie.data.labels = Object.keys(genderCounts);
  chartInstances.genderPie.data.datasets[0].data = Object.values(genderCounts);
  chartInstances.genderPie.update();

  // 7. Outcome Donut
  const outcomeCounts = countBy(filteredData, 'Outcome');
  chartInstances.outcomeDonut.data.labels = Object.keys(outcomeCounts);
  chartInstances.outcomeDonut.data.datasets[0].data = Object.values(outcomeCounts);
  chartInstances.outcomeDonut.update();
}

// ----------------------------------------------------
// Leaflet Map Visual Setup
// ----------------------------------------------------
function initLeafletMap() {
  const defaultLatLng = [37.8, -96]; // Center of USA
  leafletMap = L.map('stateMap', {
    zoomControl: false,
    attributionControl: false
  }).setView(defaultLatLng, 4);

  // Use a premium Dark Tile style for Leaflet matching the dashboard theme
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    subdomains: 'abcd',
    maxZoom: 20
  }).addTo(leafletMap);

  leafletMarkersGroup = L.layerGroup().addTo(leafletMap);
  updateLeafletMap();
}

function updateLeafletMap() {
  if (!leafletMap || !leafletMarkersGroup) return;
  
  // Clear existing state circles
  leafletMarkersGroup.clearLayers();

  // Aggregate patients and costs by state
  const stateAgg = filteredData.reduce((acc, row) => {
    if (!row.State) return acc;
    if (!acc[row.State]) {
      acc[row.State] = { count: 0, cost: 0 };
    }
    acc[row.State].count++;
    acc[row.State].cost += row.TreatmentCost;
    return acc;
  }, {});

  // Coordinates of main states in synthetic generator
  const stateLatLngMap = {
    TX: [31.9686, -99.9018],
    CA: [36.7783, -119.4179],
    NY: [40.7128, -74.0060],
    FL: [27.6648, -81.5158],
    IL: [40.6331, -89.3985]
  };

  // Add marker circles to map
  Object.entries(stateAgg).forEach(([stateCode, data]) => {
    const latLng = stateLatLngMap[stateCode];
    if (!latLng) return;

    // Radius proportional to patient counts
    const radiusVal = Math.sqrt(data.count) * 25000;

    const circle = L.circle(latLng, {
      color: '#0d9488',
      fillColor: '#0d9488',
      fillOpacity: 0.5,
      weight: 1.5,
      radius: radiusVal
    });

    circle.bindTooltip(`
      <div style="text-align: left; padding: 4px;">
        <strong>State: ${stateCode}</strong><br>
        Patients: ${data.count.toLocaleString()}<br>
        Claim Cost: $${data.cost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
      </div>
    `, { sticky: true });

    leafletMarkersGroup.addLayer(circle);
  });
}
