// Global variables
let testData = [];
let currentIndex = 0;
let isPlaying = false;
let playbackSpeed = 1;
let charts = {};
let playbackInterval = null;
let timePerFrame = 100; // milliseconds per frame at 1x speed

// ECharts theme configuration
const echartsTheme = {
    color: ['#ff6b35', '#4ecdc4', '#44af69', '#f38181', '#aa96da'],
    backgroundColor: 'transparent',
    textStyle: {
        color: '#ffffff'
    },
    title: {
        textStyle: {
            color: '#ffffff'
        }
    },
    line: {
        itemStyle: {
            borderWidth: 2
        },
        lineStyle: {
            width: 2
        }
    },
    grid: {
        borderColor: '#2a2f4a'
    }
};

// Initialize event listeners
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Loaded, initializing...');
    
    // Wait a moment for echarts to load
    setTimeout(() => {
        if (typeof echarts === 'undefined') {
            console.error('ECharts library failed to load!');
            showNotification('ECharts library failed to load', 'error');
            return;
        }
        
        document.getElementById('csvFile').addEventListener('change', handleFileSelect);
        document.getElementById('loadBtn').addEventListener('click', loadSampleData);
        document.getElementById('playBtn').addEventListener('click', play);
        document.getElementById('pauseBtn').addEventListener('click', pause);
        document.getElementById('resetBtn').addEventListener('click', reset);
        document.getElementById('speedSlider').addEventListener('input', updateSpeed);
        document.getElementById('progressSlider').addEventListener('input', scrubTimeline);

        // Initialize charts
        initializeCharts();
        
        // Load sample data on startup
        loadSampleData();
    }, 500);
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

// Initialize all charts
function initializeCharts() {
    try {
        console.log('Initializing charts...');
        
        // Function to create chart with common config
        function createChart(elementId, color, name) {
            const element = document.getElementById(elementId);
            if (!element) {
                console.error('Element not found:', elementId);
                return null;
            }
            
            const chart = echarts.init(element, null, { renderer: 'svg' });
            
            chart.setOption({
                color: [color],
                backgroundColor: 'transparent',
                tooltip: { 
                    trigger: 'axis', 
                    backgroundColor: 'rgba(0, 0, 0, 0.9)', 
                    borderColor: color,
                    textStyle: { color: '#ffffff' }
                },
                legend: { textStyle: { color: '#a0a0b0' } },
                grid: { left: '60px', right: '20px', top: '30px', bottom: '40px', containLabel: true, borderColor: '#2a2f4a' },
                xAxis: { 
                    type: 'category', 
                    data: ['0'],
                    axisLine: { lineStyle: { color: '#2a2f4a' } }, 
                    axisLabel: { color: '#a0a0b0' }
                },
                yAxis: { 
                    type: 'value',
                    axisLine: { lineStyle: { color: '#2a2f4a' } }, 
                    axisLabel: { color: '#a0a0b0' }, 
                    splitLine: { lineStyle: { color: '#1a1f3a' } }
                },
                series: [{
                    name: name,
                    data: [0],
                    type: 'line',
                    smooth: true,
                    symbol: 'none',
                    areaStyle: { opacity: 0.3 },
                    lineStyle: { width: 2 }
                }]
            });
            
            return chart;
        }
        
        // Create all charts
        charts.speedTimeChart = createChart('speedTimeChart', '#ff6b35', 'Speed');
        charts.speedDistanceChart = createChart('speedDistanceChart', '#4ecdc4', 'Speed');
        charts.steeringTimeChart = createChart('steeringTimeChart', '#f38181', 'Steering');
        charts.accelerationTimeChart = createChart('accelerationTimeChart', '#44af69', 'Acceleration');
        charts.distanceTimeChart = createChart('distanceTimeChart', '#aa96da', 'Distance');
        
        // Throttle & Brake chart (special case with two series)
        const throttleBrakeElement = document.getElementById('throttleBrakeChart');
        if (throttleBrakeElement) {
            charts.throttleBrakeChart = echarts.init(throttleBrakeElement, null, { renderer: 'svg' });
            charts.throttleBrakeChart.setOption({
                color: ['#44af69', '#e74c3c'],
                backgroundColor: 'transparent',
                tooltip: { 
                    trigger: 'axis', 
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    textStyle: { color: '#ffffff' }
                },
                legend: { data: ['Throttle', 'Brake'], textStyle: { color: '#a0a0b0' }, top: '0' },
                grid: { left: '60px', right: '20px', top: '50px', bottom: '40px', containLabel: true, borderColor: '#2a2f4a' },
                xAxis: { 
                    type: 'category', 
                    data: ['0'],
                    axisLine: { lineStyle: { color: '#2a2f4a' } }, 
                    axisLabel: { color: '#a0a0b0' }
                },
                yAxis: { 
                    type: 'value',
                    max: 100,
                    axisLine: { lineStyle: { color: '#2a2f4a' } }, 
                    axisLabel: { color: '#a0a0b0' }, 
                    splitLine: { lineStyle: { color: '#1a1f3a' } }
                },
                series: [
                    {
                        name: 'Throttle',
                        data: [0],
                        type: 'line',
                        smooth: true,
                        symbol: 'none',
                        areaStyle: { opacity: 0.3 },
                        lineStyle: { width: 2 }
                    },
                    {
                        name: 'Brake',
                        data: [0],
                        type: 'line',
                        smooth: true,
                        symbol: 'none',
                        areaStyle: { opacity: 0.3 },
                        lineStyle: { width: 2 }
                    }
                ]
            });
        }
        
        console.log('Charts initialized successfully');
        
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
        const distanceLabels = dataSlice.map(d => d.distance.toFixed(1));

        // Speed vs Time
        if (charts.speedTimeChart) {
            charts.speedTimeChart.setOption({
                xAxis: { data: timeLabels },
                series: [{ data: dataSlice.map(d => d.speed) }]
            });
        }

        // Speed vs Distance
        if (charts.speedDistanceChart) {
            charts.speedDistanceChart.setOption({
                xAxis: { data: distanceLabels },
                series: [{ data: dataSlice.map(d => d.speed) }]
            });
        }

        // Steering Angle
        if (charts.steeringTimeChart) {
            charts.steeringTimeChart.setOption({
                xAxis: { data: timeLabels },
                series: [{ data: dataSlice.map(d => d.steering_angle) }]
            });
        }

        // Acceleration
        if (charts.accelerationTimeChart) {
            charts.accelerationTimeChart.setOption({
                xAxis: { data: timeLabels },
                series: [{ data: dataSlice.map(d => d.acceleration) }]
            });
        }

        // Throttle & Brake
        if (charts.throttleBrakeChart) {
            charts.throttleBrakeChart.setOption({
                xAxis: { data: timeLabels },
                series: [
                    { data: dataSlice.map(d => d.throttle_percentage) },
                    { data: dataSlice.map(d => d.brake_percentage) }
                ]
            });
        }

        // Distance
        if (charts.distanceTimeChart) {
            charts.distanceTimeChart.setOption({
                xAxis: { data: timeLabels },
                series: [{ data: dataSlice.map(d => d.distance) }]
            });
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

// Handle window resize for responsive charts
window.addEventListener('resize', () => {
    Object.values(charts).forEach(chart => {
        if (chart) chart.resize();
    });
});
