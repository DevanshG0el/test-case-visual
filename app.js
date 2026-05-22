// Global variables
let testData = [];
let currentIndex = 0;
let isPlaying = false;
let playbackSpeed = 1;
let charts = {};
let playbackInterval = null;
let timePerFrame = 100; // milliseconds per frame at 1x speed

// Chart.js color scheme for dark racing theme
const chartColors = {
    primary: '#ff6b35',
    secondary: '#4ecdc4',
    accent1: '#f38181',
    accent2: '#44af69',
    accent3: '#aa96da',
    danger: '#e74c3c',
    text: '#ffffff',
    gridColor: '#2a2f4a',
    background: '#1a1f3a'
};

// Initialize event listeners
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('csvFile').addEventListener('change', handleFileSelect);
    document.getElementById('loadBtn').addEventListener('click', loadSampleData);
    document.getElementById('playBtn').addEventListener('click', play);
    document.getElementById('pauseBtn').addEventListener('click', pause);
    document.getElementById('resetBtn').addEventListener('click', reset);
    document.getElementById('speedSlider').addEventListener('input', updateSpeed);
    document.getElementById('progressSlider').addEventListener('input', scrubTimeline);

    // Initialize charts first
    initializeCharts();
    
    // Load sample data on startup
    loadSampleData();
});

// Load sample CSV data
function loadSampleData() {
    const csvText = `timestamp,speed,steering_angle,throttle_percentage,brake_percentage,distance,acceleration
0,0,0,0,0,0,0
1,2.5,0,15,0,2.5,2.5
2,5.2,0,25,0,7.7,2.7
3,8.1,1.2,35,0,15.8,2.9
4,11.3,2.5,40,0,27.1,3.2
5,14.8,4.1,45,0,42,3.5
6,18.5,6.3,48,0,60.5,3.7
7,22.3,9.1,50,0,82.8,3.8
8,26.2,12.5,50,0,109,3.9
9,30,16.2,50,0,139,3.8
10,33.5,19.8,48,0,172.5,3.5
11,36.8,23.1,45,0,209.3,3.3
12,39.9,26.2,40,0,249.2,3.1
13,42.7,28.9,35,0,291.9,2.8
14,45.2,31.2,30,0,337.1,2.5
15,47.3,33,25,0,384.4,2.1
16,49,34.2,20,0,433.4,1.7
17,50.2,34.8,15,0,483.6,1.2
18,51,35,10,0,534.6,0.8
19,51.5,34.8,5,0,586.1,0.5
20,51.8,34.2,0,0,637.9,0.3
21,51.9,33,0,8,688.8,0.1
22,51.5,31.2,0,15,739.3,-0.4
23,50.8,28.9,0,22,788.1,-0.7
24,49.7,26.2,0,28,835.8,-1.1
25,48.2,23.1,0,32,882.0,-1.5
26,46.3,19.8,0,35,926.3,-1.9
27,44.1,16.2,0,38,968.4,-2.2
28,41.5,12.5,0,40,1007.9,-2.6
29,38.6,9.1,0,40,1044.9,-2.9
30,35.3,6.3,0,38,1079.2,-3.3
31,31.8,4.1,0,35,1110.8,-3.5
32,28,2.5,0,30,1138.8,-3.8
33,23.9,1.2,0,25,1162.7,-4.1
34,19.6,0,0,20,1182.3,-4.3
35,15,0,0,18,1197.3,-4.6
36,10.1,0,0,15,1207.4,-4.9
37,5,0,0,12,1212.4,-5.1
38,0.5,0,0,8,1212.9,-4.5
39,0,0,0,0,1212.9,0`;
    
    try {
        parseCSV(csvText);
        showNotification('Sample data loaded successfully!', 'success');
    } catch (error) {
        showNotification('Error loading sample data: ' + error.message, 'error');
    }
}

// Handle file selection
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            parseCSV(e.target.result);
            showNotification('CSV file loaded successfully!', 'success');
        } catch (error) {
            showNotification('Error parsing CSV: ' + error.message, 'error');
        }
    };
    reader.readAsText(file);
}

// Parse CSV data
function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',');
    
    testData = [];
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        const row = {};
        headers.forEach((header, index) => {
            row[header.trim()] = parseFloat(values[index]) || 0;
        });
        testData.push(row);
    }

    currentIndex = 0;
    reset();
}

// Play functionality
function play() {
    if (testData.length === 0) {
        showNotification('Please load a CSV file first', 'error');
        return;
    }
    isPlaying = true;
    document.getElementById('playBtn').disabled = true;
    document.getElementById('pauseBtn').disabled = false;
    playbackInterval = setInterval(() => {
        if (currentIndex < testData.length - 1) {
            currentIndex++;
            updateUI();
        } else {
            pause();
            showNotification('Test case replay finished!', 'success');
        }
    }, timePerFrame / playbackSpeed);
}

// Pause functionality
function pause() {
    isPlaying = false;
    if (playbackInterval) {
        clearInterval(playbackInterval);
        playbackInterval = null;
    }
    document.getElementById('playBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
}

// Reset functionality
function reset() {
    pause();
    currentIndex = 0;
    document.getElementById('playBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
    updateUI();
    initializeCharts();
}

// Update playback speed
function updateSpeed(event) {
    playbackSpeed = parseFloat(event.target.value);
    document.getElementById('speedValue').textContent = playbackSpeed + 'x';
    
    // If playing, restart with new speed
    if (isPlaying) {
        pause();
        play();
    }
}

// Scrub timeline
function scrubTimeline(event) {
    if (testData.length === 0) return;
    pause(); // Stop playback when scrubbing
    const percentage = parseFloat(event.target.value);
    currentIndex = Math.floor((percentage / 100) * (testData.length - 1));
    updateUI();
}

// Update UI with current data
function updateUI() {
    if (testData.length === 0 || currentIndex >= testData.length) return;

    const currentData = testData[currentIndex];

    // Update stat cards
    document.getElementById('speedStat').textContent = currentData.speed.toFixed(1) + ' km/h';
    document.getElementById('steeringStat').textContent = currentData.steering_angle.toFixed(1) + '°';
    document.getElementById('throttleStat').textContent = currentData.throttle_percentage.toFixed(0) + '%';
    document.getElementById('brakeStat').textContent = currentData.brake_percentage.toFixed(0) + '%';
    document.getElementById('distanceStat').textContent = currentData.distance.toFixed(1) + ' m';

    // Update progress slider and time info
    const percentage = (currentIndex / (testData.length - 1)) * 100;
    document.getElementById('progressSlider').value = percentage;
    document.getElementById('timeInfo').textContent = 
        currentIndex + 's / ' + (testData.length - 1) + 's';

    // Update charts with data up to current point
    updateCharts(currentIndex);
}

// Initialize all charts with Chart.js
function initializeCharts() {
    try {
        const baseOptions = {
            responsive: true,
            maintainAspectRatio: true,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { 
                    display: true,
                    labels: { color: chartColors.text, padding: 15, font: { size: 12, weight: 'bold' } }
                },
                filler: { propagate: true }
            },
            scales: {
                y: {
                    ticks: { color: chartColors.text },
                    grid: { color: chartColors.gridColor, drawBorder: false },
                    beginAtZero: true
                },
                x: {
                    ticks: { color: chartColors.text },
                    grid: { color: chartColors.gridColor, drawBorder: false }
                }
            }
        };

        // Speed vs Time Chart
        const speedTimeCtx = document.getElementById('speedTimeChart');
        if (speedTimeCtx && charts.speedTimeChart) {
            charts.speedTimeChart.destroy();
        }
        charts.speedTimeChart = new Chart(speedTimeCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Speed (km/h)',
                    data: [],
                    borderColor: chartColors.primary,
                    backgroundColor: 'rgba(255, 107, 53, 0.15)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 0,
                    borderWidth: 2.5,
                    segment: { borderColor: chartColors.primary }
                }]
            },
            options: baseOptions
        });

        // Speed vs Distance Chart
        const speedDistanceCtx = document.getElementById('speedDistanceChart');
        if (speedDistanceCtx && charts.speedDistanceChart) {
            charts.speedDistanceChart.destroy();
        }
        charts.speedDistanceChart = new Chart(speedDistanceCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Speed (km/h)',
                    data: [],
                    borderColor: chartColors.secondary,
                    backgroundColor: 'rgba(78, 205, 196, 0.15)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 0,
                    borderWidth: 2.5
                }]
            },
            options: baseOptions
        });

        // Steering Angle vs Time Chart
        const steeringCtx = document.getElementById('steeringTimeChart');
        if (steeringCtx && charts.steeringTimeChart) {
            charts.steeringTimeChart.destroy();
        }
        charts.steeringTimeChart = new Chart(steeringCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Steering Angle (°)',
                    data: [],
                    borderColor: chartColors.accent1,
                    backgroundColor: 'rgba(243, 129, 129, 0.15)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 0,
                    borderWidth: 2.5
                }]
            },
            options: baseOptions
        });

        // Acceleration vs Time Chart
        const accelerationCtx = document.getElementById('accelerationTimeChart');
        if (accelerationCtx && charts.accelerationTimeChart) {
            charts.accelerationTimeChart.destroy();
        }
        charts.accelerationTimeChart = new Chart(accelerationCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Acceleration (m/s²)',
                    data: [],
                    borderColor: chartColors.accent2,
                    backgroundColor: 'rgba(68, 175, 105, 0.15)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 0,
                    borderWidth: 2.5
                }]
            },
            options: baseOptions
        });

        // Throttle & Brake vs Time Chart
        const throttleBrakeCtx = document.getElementById('throttleBrakeChart');
        if (throttleBrakeCtx && charts.throttleBrakeChart) {
            charts.throttleBrakeChart.destroy();
        }
        charts.throttleBrakeChart = new Chart(throttleBrakeCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Throttle (%)',
                        data: [],
                        borderColor: chartColors.accent2,
                        backgroundColor: 'rgba(68, 175, 105, 0.15)',
                        tension: 0.4,
                        fill: true,
                        pointRadius: 0,
                        borderWidth: 2.5,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Brake (%)',
                        data: [],
                        borderColor: chartColors.danger,
                        backgroundColor: 'rgba(231, 76, 60, 0.15)',
                        tension: 0.4,
                        fill: true,
                        pointRadius: 0,
                        borderWidth: 2.5,
                        yAxisID: 'y'
                    }
                ]
            },
            options: baseOptions
        });

        // Distance vs Time Chart
        const distanceCtx = document.getElementById('distanceTimeChart');
        if (distanceCtx && charts.distanceTimeChart) {
            charts.distanceTimeChart.destroy();
        }
        charts.distanceTimeChart = new Chart(distanceCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Distance (m)',
                    data: [],
                    borderColor: chartColors.accent3,
                    backgroundColor: 'rgba(170, 150, 218, 0.15)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 0,
                    borderWidth: 2.5
                }]
            },
            options: baseOptions
        });

    } catch (error) {
        console.error('Error initializing charts:', error);
        showNotification('Error initializing charts: ' + error.message, 'error');
    }
}

// Update charts with current data
function updateCharts(upToIndex) {
    if (testData.length === 0) return;

    try {
        const dataSlice = testData.slice(0, upToIndex + 1);
        const timeLabels = dataSlice.map((_, i) => i.toString());

        // Speed vs Time
        if (charts.speedTimeChart) {
            charts.speedTimeChart.data.labels = timeLabels;
            charts.speedTimeChart.data.datasets[0].data = dataSlice.map(d => d.speed);
            charts.speedTimeChart.update('none');
        }

        // Speed vs Distance
        if (charts.speedDistanceChart) {
            charts.speedDistanceChart.data.labels = dataSlice.map(d => d.distance.toFixed(1));
            charts.speedDistanceChart.data.datasets[0].data = dataSlice.map(d => d.speed);
            charts.speedDistanceChart.update('none');
        }

        // Steering Angle vs Time
        if (charts.steeringTimeChart) {
            charts.steeringTimeChart.data.labels = timeLabels;
            charts.steeringTimeChart.data.datasets[0].data = dataSlice.map(d => d.steering_angle);
            charts.steeringTimeChart.update('none');
        }

        // Acceleration vs Time
        if (charts.accelerationTimeChart) {
            charts.accelerationTimeChart.data.labels = timeLabels;
            charts.accelerationTimeChart.data.datasets[0].data = dataSlice.map(d => d.acceleration);
            charts.accelerationTimeChart.update('none');
        }

        // Throttle & Brake vs Time
        if (charts.throttleBrakeChart) {
            charts.throttleBrakeChart.data.labels = timeLabels;
            charts.throttleBrakeChart.data.datasets[0].data = dataSlice.map(d => d.throttle_percentage);
            charts.throttleBrakeChart.data.datasets[1].data = dataSlice.map(d => d.brake_percentage);
            charts.throttleBrakeChart.update('none');
        }

        // Distance vs Time
        if (charts.distanceTimeChart) {
            charts.distanceTimeChart.data.labels = timeLabels;
            charts.distanceTimeChart.data.datasets[0].data = dataSlice.map(d => d.distance);
            charts.distanceTimeChart.update('none');
        }
    } catch (error) {
        console.error('Error updating charts:', error);
    }
}

// Show notification
function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = 'notification show ' + type;
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}
