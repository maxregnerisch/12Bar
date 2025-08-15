/**
 * ARM64 Utilities for Windows 12
 * 
 * This module provides utilities and optimizations specifically for ARM64 devices
 * running Windows 12. It includes functions for device detection, performance
 * optimization, power management, and thermal management.
 */

const os = require('os');
const { exec } = require('child_process');
const Store = require('electron-store');
const store = new Store();

/**
 * Check if the current device is using an ARM64 processor
 * @returns {boolean} True if the device is using ARM64 architecture
 */
function isARM64() {
    return os.arch() === 'arm64';
}

/**
 * Check if the current OS is Windows 12
 * @returns {boolean} True if the OS is Windows 12
 */
function isWindows12() {
    // Windows 12 is not released yet, so we'll simulate this check
    // In a real implementation, this would check the OS version
    const osVersion = os.release();
    
    // Windows 12 will likely have a version number higher than 10.0.22000
    // This is just a placeholder logic
    const versionParts = osVersion.split('.');
    if (versionParts.length >= 3) {
        const buildNumber = parseInt(versionParts[2]);
        return buildNumber >= 25000; // Assuming Windows 12 will have build numbers 25000+
    }
    
    return false;
}

/**
 * Get the device form factor (desktop, laptop, tablet, etc.)
 * @returns {Promise<string>} The device form factor
 */
function getDeviceFormFactor() {
    return new Promise((resolve) => {
        if (process.platform !== 'win32') {
            resolve('desktop'); // Default for non-Windows platforms
            return;
        }
        
        // Use PowerShell to detect the device form factor
        exec('powershell.exe "Get-WmiObject -Class Win32_ComputerSystem | Select-Object -ExpandProperty PCSystemType"', (error, stdout) => {
            if (error) {
                resolve('desktop'); // Default if detection fails
                return;
            }
            
            // PCSystemType values:
            // 0 = Unspecified
            // 1 = Desktop
            // 2 = Mobile/Laptop
            // 3 = Workstation
            // 4 = Enterprise Server
            // 5 = SOHO Server
            // 6 = Appliance PC
            // 7 = Performance Server
            // 8 = Maximum
            // 9 = Tablet (added in newer Windows versions)
            // 10 = Convertible (added in newer Windows versions)
            // 11 = Detachable (added in newer Windows versions)
            
            const pcSystemType = parseInt(stdout.trim());
            
            // Check if the device has a touch screen
            exec('powershell.exe "Get-WmiObject -Class Win32_TouchDevice | Measure-Object | Select-Object -ExpandProperty Count"', (touchError, touchStdout) => {
                const hasTouchScreen = !touchError && parseInt(touchStdout.trim()) > 0;
                
                switch (pcSystemType) {
                    case 1:
                        resolve('desktop');
                        break;
                    case 2:
                        resolve(hasTouchScreen ? 'touchscreen-laptop' : 'laptop');
                        break;
                    case 9:
                        resolve('tablet');
                        break;
                    case 10:
                        resolve('convertible');
                        break;
                    case 11:
                        resolve('detachable');
                        break;
                    default:
                        resolve('desktop'); // Default
                }
            });
        });
    });
}

/**
 * Get optimal performance settings based on device capabilities
 * @returns {Promise<Object>} The optimal performance settings
 */
function getOptimalPerformanceSettings() {
    return new Promise(async (resolve) => {
        const isArm64Device = isARM64();
        const isWin12Device = isWindows12();
        const formFactor = await getDeviceFormFactor();
        
        // Default settings
        const defaultSettings = {
            powerSavingMode: false,
            animationsEnabled: true,
            backgroundBlurEnabled: true,
            refreshRate: 60,
            useHardwareAcceleration: true
        };
        
        // Get current settings from store or use defaults
        const currentSettings = store.get('performance-settings') || defaultSettings;
        
        // Check if the device is running on battery
        let onBattery = false;
        
        if (process.platform === 'win32') {
            try {
                const { execSync } = require('child_process');
                const powerStatus = execSync('powershell.exe "(Get-WmiObject -Class Win32_Battery).BatteryStatus"').toString().trim();
                
                // BatteryStatus: 1 = Discharging, 2 = AC Power
                onBattery = powerStatus === '1';
            } catch (error) {
                // Ignore errors, assume AC power
            }
        }
        
        // Optimize settings based on device capabilities
        let optimizedSettings = { ...currentSettings };
        
        if (isArm64Device) {
            // ARM64-specific optimizations
            if (onBattery) {
                // Optimize for battery life on ARM64 devices
                optimizedSettings.powerSavingMode = true;
                optimizedSettings.animationsEnabled = false;
                optimizedSettings.backgroundBlurEnabled = false;
                optimizedSettings.refreshRate = 30;
            } else {
                // Balanced settings for ARM64 devices on AC power
                optimizedSettings.powerSavingMode = false;
                optimizedSettings.animationsEnabled = true;
                optimizedSettings.backgroundBlurEnabled = true;
                optimizedSettings.refreshRate = 60;
            }
            
            // Form factor specific optimizations
            if (formFactor === 'tablet' || formFactor === 'detachable') {
                // Optimize for touch on tablets and detachables
                optimizedSettings.touchOptimized = true;
            }
        }
        
        // Save optimized settings to store
        store.set('performance-settings', optimizedSettings);
        
        resolve(optimizedSettings);
    });
}

/**
 * Apply performance settings to a window
 * @param {BrowserWindow} window The Electron window to apply settings to
 */
function applyPerformanceSettings(window) {
    const settings = store.get('performance-settings');
    
    if (!settings) return;
    
    // Apply settings to the window
    if (settings.refreshRate) {
        // Set refresh rate
        if (window.webContents) {
            window.webContents.send('set-refresh-rate', settings.refreshRate);
        }
    }
    
    if (settings.animationsEnabled === false) {
        // Disable animations
        if (window.webContents) {
            window.webContents.send('set-animations-enabled', false);
        }
    }
    
    if (settings.backgroundBlurEnabled === false) {
        // Disable background blur
        if (window.webContents) {
            window.webContents.send('set-background-blur', false);
        }
    }
    
    if (settings.powerSavingMode) {
        // Enable power saving mode
        if (window.webContents) {
            window.webContents.send('enable-power-saving');
        }
    }
    
    if (settings.useHardwareAcceleration === false) {
        // Disable hardware acceleration
        if (window.webContents) {
            window.webContents.send('disable-hardware-acceleration');
        }
    }
}

/**
 * Start monitoring the system for changes that might require settings adjustments
 * @param {BrowserWindow} window The Electron window to update
 */
function startSystemMonitoring(window) {
    // Monitor battery status
    if (process.platform === 'win32') {
        // Check battery status every 30 seconds
        setInterval(() => {
            try {
                const { execSync } = require('child_process');
                const powerStatus = execSync('powershell.exe "(Get-WmiObject -Class Win32_Battery).BatteryStatus"').toString().trim();
                
                // BatteryStatus: 1 = Discharging, 2 = AC Power
                const onBattery = powerStatus === '1';
                
                // Get battery level
                const batteryLevel = parseInt(execSync('powershell.exe "(Get-WmiObject -Class Win32_Battery).EstimatedChargeRemaining"').toString().trim());
                
                // Notify renderer process of power source change
                if (window.webContents) {
                    window.webContents.send('power-source-changed', { onBattery, batteryLevel });
                }
                
                // Adjust settings based on battery status
                const settings = store.get('performance-settings');
                
                if (onBattery && batteryLevel < 20 && !settings.powerSavingMode) {
                    // Enable power saving mode on low battery
                    const newSettings = { ...settings, powerSavingMode: true, animationsEnabled: false, backgroundBlurEnabled: false };
                    store.set('performance-settings', newSettings);
                    applyPerformanceSettings(window);
                } else if (!onBattery && settings.powerSavingMode) {
                    // Disable power saving mode when plugged in
                    const newSettings = { ...settings, powerSavingMode: false, animationsEnabled: true, backgroundBlurEnabled: true };
                    store.set('performance-settings', newSettings);
                    applyPerformanceSettings(window);
                }
            } catch (error) {
                // Ignore errors
            }
        }, 30000);
        
        // Monitor thermal state
        setInterval(() => {
            try {
                // In a real implementation, this would use WMI to get thermal information
                // For demo purposes, we'll use CPU usage as a proxy for thermal state
                const cpuUsage = os.loadavg()[0] * 100;
                
                if (cpuUsage > 80) {
                    // High CPU usage might indicate thermal issues
                    const settings = store.get('performance-settings');
                    
                    if (!settings.powerSavingMode) {
                        // Enable power saving mode to reduce heat
                        const newSettings = { ...settings, powerSavingMode: true, animationsEnabled: false, backgroundBlurEnabled: false };
                        store.set('performance-settings', newSettings);
                        applyPerformanceSettings(window);
                        
                        // Notify renderer process of thermal state change
                        if (window.webContents) {
                            window.webContents.send('thermal-state-changed', 'hot');
                        }
                    }
                }
            } catch (error) {
                // Ignore errors
            }
        }, 60000);
    }
}

/**
 * Get detailed information about the ARM64 processor
 * @returns {Promise<Object>} Processor details
 */
function getARM64ProcessorDetails() {
    return new Promise((resolve) => {
        if (!isARM64() || process.platform !== 'win32') {
            resolve({
                Name: 'Unknown ARM64 Processor',
                NumberOfCores: os.cpus().length,
                MaxClockSpeed: 'Unknown'
            });
            return;
        }
        
        // Use PowerShell to get processor details
        exec('powershell.exe "Get-WmiObject -Class Win32_Processor | Select-Object -Property Name, NumberOfCores, MaxClockSpeed | ConvertTo-Json"', (error, stdout) => {
            if (error) {
                resolve({
                    Name: 'Unknown ARM64 Processor',
                    NumberOfCores: os.cpus().length,
                    MaxClockSpeed: 'Unknown'
                });
                return;
            }
            
            try {
                const processorInfo = JSON.parse(stdout.trim());
                resolve(processorInfo);
            } catch (parseError) {
                resolve({
                    Name: 'Unknown ARM64 Processor',
                    NumberOfCores: os.cpus().length,
                    MaxClockSpeed: 'Unknown'
                });
            }
        });
    });
}

module.exports = {
    isARM64,
    isWindows12,
    getDeviceFormFactor,
    getOptimalPerformanceSettings,
    applyPerformanceSettings,
    startSystemMonitoring,
    getARM64ProcessorDetails
};

