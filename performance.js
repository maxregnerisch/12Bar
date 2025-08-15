const { ipcRenderer } = require('electron');
const os = require('os');
const { exec } = require('child_process');
const $ = require('jquery');

/**
 * Performance Monitoring for ARM64 Devices
 * 
 * This module provides performance monitoring capabilities specifically
 * optimized for ARM64 devices running Windows 12.
 */

// Device information
let deviceInfo = null;
let performanceSettings = null;
let processorDetails = null;

// Performance metrics
let cpuUsage = [];
let memoryUsage = [];
let batteryLevel = null;
let batteryCharging = false;
let thermalState = 'normal';
let performanceMode = 'balanced';

// Initialize
function initialize() {
    // Get device information
    ipcRenderer.send('get-device-info');
    ipcRenderer.send('get-performance-settings');
    ipcRenderer.send('get-arm64-processor-details');
    
    // Start monitoring
    startMonitoring();
}

// Start performance monitoring
function startMonitoring() {
    // Monitor CPU usage
    setInterval(updateCpuUsage, 2000);
    
    // Monitor memory usage
    setInterval(updateMemoryUsage, 5000);
    
    // Monitor battery status
    if (navigator.getBattery) {
        navigator.getBattery().then(battery => {
            updateBatteryStatus(battery);
            
            battery.addEventListener('levelchange', () => {
                updateBatteryStatus(battery);
            });
            
            battery.addEventListener('chargingchange', () => {
                updateBatteryStatus(battery);
            });
        });
    }
    
    // Monitor thermal state (Windows-specific)
    if (process.platform === 'win32') {
        setInterval(updateThermalState, 10000);
    }
}

// Update CPU usage
function updateCpuUsage() {
    const cpuInfo = os.cpus();
    const cores = cpuInfo.length;
    
    // Calculate CPU usage per core
    const usagePerCore = cpuInfo.map(cpu => {
        const total = Object.values(cpu.times).reduce((acc, time) => acc + time, 0);
        const idle = cpu.times.idle;
        return 100 - (idle / total * 100);
    });
    
    // Calculate average CPU usage
    const averageUsage = usagePerCore.reduce((acc, usage) => acc + usage, 0) / cores;
    
    // Add to history (keep last 30 samples)
    cpuUsage.push(averageUsage);
    if (cpuUsage.length > 30) {
        cpuUsage.shift();
    }
    
    // Update UI if available
    if ($('.cpu-usage-value').length) {
        $('.cpu-usage-value').text(`${Math.round(averageUsage)}%`);
        updateCpuChart();
    }
    
    // Check for high CPU usage
    if (averageUsage > 80 && performanceSettings && !performanceSettings.powerSavingMode) {
        // Suggest power saving mode
        showNotification('High CPU Usage', 'Your CPU usage is high. Consider enabling power saving mode to conserve battery.');
    }
}

// Update memory usage
function updateMemoryUsage() {
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const usedMemory = totalMemory - freeMemory;
    const percentUsed = (usedMemory / totalMemory) * 100;
    
    // Add to history (keep last 30 samples)
    memoryUsage.push(percentUsed);
    if (memoryUsage.length > 30) {
        memoryUsage.shift();
    }
    
    // Update UI if available
    if ($('.memory-usage-value').length) {
        $('.memory-usage-value').text(`${Math.round(percentUsed)}%`);
        updateMemoryChart();
    }
    
    // Check for high memory usage
    if (percentUsed > 90) {
        showNotification('High Memory Usage', 'Your system is using a lot of memory. Consider closing some applications.');
    }
}

// Update battery status
function updateBatteryStatus(battery) {
    batteryLevel = battery.level * 100;
    batteryCharging = battery.charging;
    
    // Update UI if available
    if ($('.battery-level-value').length) {
        $('.battery-level-value').text(`${Math.round(batteryLevel)}%`);
        $('.battery-status').text(batteryCharging ? 'Charging' : 'Discharging');
    }
    
    // Check for low battery
    if (batteryLevel < 20 && !batteryCharging && performanceSettings && !performanceSettings.powerSavingMode) {
        // Enable power saving mode
        ipcRenderer.send('update-performance-settings', { powerSavingMode: true });
        showNotification('Low Battery', 'Battery level is below 20%. Power saving mode has been enabled.');
    }
}

// Update thermal state
function updateThermalState() {
    // In a real implementation, this would use Windows Management Instrumentation (WMI)
    // to get thermal information. For demo purposes, we'll simulate it.
    exec('powershell.exe "Get-WmiObject -Class Win32_TemperatureProbe"', (error, stdout) => {
        // This command will likely fail on most systems as it requires specific hardware support
        // We'll use a simulated value instead
        
        // Simulate thermal state based on CPU usage
        const avgCpuUsage = cpuUsage.length > 0 ? 
            cpuUsage.reduce((acc, val) => acc + val, 0) / cpuUsage.length : 0;
        
        if (avgCpuUsage > 80) {
            thermalState = 'hot';
        } else if (avgCpuUsage > 60) {
            thermalState = 'warm';
        } else {
            thermalState = 'normal';
        }
        
        // Update UI if available
        if ($('.thermal-state-value').length) {
            $('.thermal-state-value').text(thermalState.charAt(0).toUpperCase() + thermalState.slice(1));
        }
        
        // Check for high temperature
        if (thermalState === 'hot' && performanceSettings && !performanceSettings.powerSavingMode) {
            // Enable power saving mode
            ipcRenderer.send('update-performance-settings', { powerSavingMode: true });
            showNotification('High Temperature', 'Your device is running hot. Power saving mode has been enabled to reduce temperature.');
        }
    });
}

// Update CPU usage chart
function updateCpuChart() {
    // This would use a charting library in a real implementation
    // For demo purposes, we'll create a simple bar chart
    const chartContainer = $('.cpu-usage-chart');
    if (chartContainer.length) {
        chartContainer.empty();
        
        cpuUsage.forEach(usage => {
            const bar = $('<div class="chart-bar"></div>');
            bar.css('height', `${usage}%`);
            chartContainer.append(bar);
        });
    }
}

// Update memory usage chart
function updateMemoryChart() {
    // This would use a charting library in a real implementation
    // For demo purposes, we'll create a simple bar chart
    const chartContainer = $('.memory-usage-chart');
    if (chartContainer.length) {
        chartContainer.empty();
        
        memoryUsage.forEach(usage => {
            const bar = $('<div class="chart-bar"></div>');
            bar.css('height', `${usage}%`);
            chartContainer.append(bar);
        });
    }
}

// Show notification
function showNotification(title, message) {
    // In a real implementation, this would use the Windows notification system
    // For demo purposes, we'll create a simple notification element
    const notification = $(`
        <div class="performance-notification">
            <div class="notification-title">${title}</div>
            <div class="notification-message">${message}</div>
        </div>
    `);
    
    $('body').append(notification);
    
    // Remove notification after 5 seconds
    setTimeout(() => {
        notification.fadeOut(500, () => {
            notification.remove();
        });
    }, 5000);
}

// Change performance mode
function setPerformanceMode(mode) {
    performanceMode = mode;
    
    // Update performance settings based on mode
    let newSettings = {};
    
    switch (mode) {
        case 'power-saving':
            newSettings = {
                powerSavingMode: true,
                animationsEnabled: false,
                backgroundBlurEnabled: false,
                refreshRate: 30
            };
            break;
        case 'balanced':
            newSettings = {
                powerSavingMode: false,
                animationsEnabled: true,
                backgroundBlurEnabled: true,
                refreshRate: 60
            };
            break;
        case 'performance':
            newSettings = {
                powerSavingMode: false,
                animationsEnabled: true,
                backgroundBlurEnabled: true,
                refreshRate: 120,
                useHardwareAcceleration: true
            };
            break;
    }
    
    // Apply new settings
    ipcRenderer.send('update-performance-settings', newSettings);
    
    // Update UI if available
    if ($('.performance-mode-value').length) {
        $('.performance-mode-value').text(mode.charAt(0).toUpperCase() + mode.slice(1));
    }
}

// Event listeners
ipcRenderer.on('device-info', (_event, info) => {
    deviceInfo = info;
});

ipcRenderer.on('performance-settings', (_event, settings) => {
    performanceSettings = settings;
});

ipcRenderer.on('arm64-processor-details', (_event, details) => {
    processorDetails = details;
});

// Export functions
module.exports = {
    initialize,
    setPerformanceMode,
    getCpuUsage: () => cpuUsage,
    getMemoryUsage: () => memoryUsage,
    getBatteryLevel: () => batteryLevel,
    getBatteryCharging: () => batteryCharging,
    getThermalState: () => thermalState,
    getPerformanceMode: () => performanceMode
};

