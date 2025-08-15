# 12Bar - Windows 12 TopChrome Experience

An Electron-based replica of the Windows 12 topChrome UI with enhanced ARM64 support, performance monitoring, and Windows 12 Copilot integration.

## Features

### Core Features
- Windows 12-style top bar UI
- Dark and light theme support
- Quick access to system functions
- Customizable appearance

### ARM64 Enhancements
- Optimized performance for ARM64 devices
- Adaptive UI based on device form factor
- Power management optimizations
- Thermal management
- Touch-optimized interface for tablets and convertibles

### Windows 12 Copilot Integration
- AI assistant interface
- Voice input support
- Contextual suggestions
- ARM64-optimized performance

### Performance Monitoring
- Real-time CPU and memory usage tracking
- Battery status monitoring
- Thermal state monitoring
- Performance mode selection (Power Saving, Balanced, Performance)
- Automatic optimization based on device state

## System Requirements

- Windows 10/11/12
- x64 or ARM64 processor
- 4GB RAM
- 100MB disk space

## Installation

### For x64 Systems
```
npm run build
```

### For ARM64 Systems
```
npm run build:arm64
```

### For Both Architectures
```
npm run build:all
```

## Development

### Setup
```
npm install
```

### Running
```
npm start
```

### Debugging
```
npm run start-debug
```

### Rebuilding Native Modules
For x64:
```
npm run rebuild
```

For ARM64:
```
npm run rebuild:arm64
```

## ARM64-Specific Features

### Device Detection
The application automatically detects ARM64 devices and applies optimizations specifically designed for these processors.

### Form Factor Detection
Detects the device form factor (desktop, laptop, tablet, convertible, detachable) and adjusts the UI accordingly:
- Larger touch targets for tablets and detachables
- Optimized layouts for different screen sizes
- Adaptive UI based on device orientation

### Performance Modes
Three performance modes are available:
1. **Power Saving**: Maximizes battery life by reducing animations, disabling background blur, and lowering refresh rate
2. **Balanced**: Optimal balance between performance and battery life
3. **Performance**: Maximizes performance with full animations and effects

### Automatic Optimization
The application automatically adjusts settings based on:
- Battery level and charging status
- CPU usage and thermal state
- Device form factor
- Available memory

## Windows 12 Copilot

The integrated Windows 12 Copilot provides:
- Natural language interaction
- System information and control
- Performance recommendations
- ARM64-specific optimizations

## License

ISC License

## Credits

Created by Futur3Sn0w
Enhanced for ARM64 by maxregnerisch

