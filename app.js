let userProfile = JSON.parse(localStorage.getItem('smay_profile')) || null;
let weightHistory = JSON.parse(localStorage.getItem('smay_history')) || [];
let weightChart = null;

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    if (userProfile && weightHistory.length > 0) {
        showView('dashboard-view');
        renderDashboard();
    } else {
        showView('form-view');
    }
});

// Navigation views
function showView(viewId) {
    document.querySelectorAll('.view').forEach(view => {
        if(view.id === viewId) {
            view.classList.remove('hidden');
            view.classList.add('active');
        } else {
            view.classList.remove('active');
            view.classList.add('hidden');
        }
    });
}

// Soumission du premier formulaire
document.getElementById('data-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    userProfile = {
        nom: document.getElementById('nom').value,
        taille: parseFloat(document.getElementById('taille').value)
    };
    
    const initialWeight = parseFloat(document.getElementById('poids').value);
    
    // Add first entry to history
    weightHistory = [{
        id: Date.now(),
        date: new Date().toISOString(),
        weight: initialWeight
    }];
    
    saveData();
    showView('dashboard-view');
    renderDashboard();
});

function saveData() {
    localStorage.setItem('smay_profile', JSON.stringify(userProfile));
    localStorage.setItem('smay_history', JSON.stringify(weightHistory));
}

// Modal functions
function openAddWeightModal() {
    document.getElementById('add-weight-modal').classList.remove('hidden');
    document.getElementById('new-weight-input').value = '';
    document.getElementById('new-weight-input').focus();
}

function closeAddWeightModal() {
    document.getElementById('add-weight-modal').classList.add('hidden');
}

function saveNewWeight() {
    const val = document.getElementById('new-weight-input').value;
    if(!val) return;
    
    const weight = parseFloat(val);
    weightHistory.unshift({ // Add to beginning
        id: Date.now(),
        date: new Date().toISOString(),
        weight: weight
    });
    
    // Sort by date descending
    weightHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    saveData();
    closeAddWeightModal();
    renderDashboard();
}

function deleteEntry(id) {
    if(weightHistory.length === 1) {
        alert("Vous ne pouvez pas supprimer la seule pesée de l'historique. Réinitialisez le profil si besoin.");
        return;
    }
    
    weightHistory = weightHistory.filter(item => item.id !== id);
    saveData();
    renderDashboard();
}

// Formatting Dates
function formatDate(isoString) {
    const date = new Date(isoString);
    const options = { weekday: 'short', day: 'numeric', month: 'short' };
    let formatted = date.toLocaleDateString('fr-FR', options);
    // capitalize first letter
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

// Render Dashboard
function renderDashboard() {
    if(!userProfile || weightHistory.length === 0) return;
    
    document.getElementById('user-greeting').innerText = `Bonjour ${userProfile.nom}`;
    
    const currentEntry = weightHistory[0]; // newest
    const currentWeight = currentEntry.weight;
    
    document.getElementById('current-weight').innerText = currentWeight;
    
    // Calculate Diff
    const diffEl = document.getElementById('weight-diff');
    if(weightHistory.length > 1) {
        // Find oldest entry in history or previous entry
        const oldestEntry = weightHistory[weightHistory.length - 1];
        const diff = currentWeight - oldestEntry.weight;
        const sign = diff > 0 ? '+' : '';
        diffEl.innerText = `${sign}${diff.toFixed(1)}kg depuis le ${formatDate(oldestEntry.date)}`;
        
        if(diff < 0) {
            diffEl.className = 'kpi-diff negative';
        } else if (diff > 0) {
            diffEl.className = 'kpi-diff positive';
        } else {
            diffEl.className = 'kpi-diff';
            diffEl.style.color = 'var(--text-muted)';
        }
    } else {
        diffEl.innerText = "Première pesée";
        diffEl.style.color = 'var(--text-muted)';
    }
    
    // Calculate IMC
    const heightM = userProfile.taille / 100;
    const imc = (currentWeight / (heightM * heightM)).toFixed(1);
    document.getElementById('current-imc').innerText = imc;
    
    const imcBadge = document.getElementById('imc-status');
    if(imc < 18.5) { imcBadge.innerText = "Maigreur"; imcBadge.style.background = "#fef08a"; imcBadge.style.color = "#854d0e"; }
    else if(imc < 25) { imcBadge.innerText = "Normal"; imcBadge.style.background = "#dcfce7"; imcBadge.style.color = "#166534"; }
    else if(imc < 30) { imcBadge.innerText = "Surpoids"; imcBadge.style.background = "#ffedd5"; imcBadge.style.color = "#9a3412"; }
    else { imcBadge.innerText = "Obésité"; imcBadge.style.background = "#fee2e2"; imcBadge.style.color = "#991b1b"; }
    
    renderHistoryList();
    renderChart();
}

function renderHistoryList() {
    const listContainer = document.getElementById('history-list');
    listContainer.innerHTML = '';
    
    weightHistory.forEach(item => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <div>
                <div class="history-date">${formatDate(item.date)}</div>
                <div class="history-weight">${item.weight} kg</div>
            </div>
            <button class="delete-btn" onclick="deleteEntry(${item.id})" title="Supprimer">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
        `;
        listContainer.appendChild(div);
    });
}

function renderChart() {
    const ctx = document.getElementById('weightChart').getContext('2d');
    
    // Sort data chronological for chart
    const chronologicalData = [...weightHistory].reverse();
    const labels = chronologicalData.map(item => {
        const d = new Date(item.date);
        return `${d.getDate()}/${d.getMonth()+1}`;
    });
    const dataPts = chronologicalData.map(item => item.weight);
    
    // Calculate min and max for chart Y axis to look like screenshot
    const minWeight = Math.min(...dataPts);
    const maxWeight = Math.max(...dataPts);

    if(weightChart) {
        weightChart.destroy();
    }
    
    weightChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Poids (kg)',
                data: dataPts,
                borderColor: '#0ea5e9',
                backgroundColor: 'rgba(14, 165, 233, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#0ea5e9',
                pointBorderWidth: 2,
                pointRadius: 4,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    min: Math.floor(minWeight) - 1,
                    max: Math.ceil(maxWeight) + 1,
                    grid: { color: '#f1f5f9', drawBorder: false },
                    ticks: { color: '#94a3b8', font: { size: 10 } }
                },
                x: {
                    grid: { display: false, drawBorder: false },
                    ticks: { color: '#94a3b8', font: { size: 10 } }
                }
            }
        }
    });
}
