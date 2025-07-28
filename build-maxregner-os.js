/**
 * MaxRegner OS Build Script
 * Builds and packages 12Bar for MaxRegner OS
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Building 12Bar for MaxRegner OS...\n');

// Build configuration
const buildConfig = {
    platform: 'win32',
    arch: 'x64',
    productName: '12Bar MaxRegner OS',
    appId: 'com.maxregner.12bar-maxregner-os',
    outputDir: '../build/maxregner-os'
};

async function buildForMaxRegnerOS() {
    try {
        console.log('📦 Installing dependencies...');
        execSync('npm install', { stdio: 'inherit' });

        console.log('🔧 Rebuilding native modules...');
        execSync('npm run rebuild', { stdio: 'inherit' });

        console.log('🎨 Applying MaxRegner OS optimizations...');
        
        // Create optimized package.json for build
        const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
        packageJson.build.productName = buildConfig.productName;
        packageJson.build.appId = buildConfig.appId;
        packageJson.build.directories.output = buildConfig.outputDir;
        
        // Add MaxRegner OS specific build options
        packageJson.build.win.extraResources = [
            {
                from: 'maxregner-os-config.js',
                to: 'maxregner-os-config.js'
            },
            {
                from: 'maxregner-os-theme.css',
                to: 'maxregner-os-theme.css'
            }
        ];

        // Write temporary build package.json
        fs.writeFileSync('package-build.json', JSON.stringify(packageJson, null, 2));

        console.log('🏗️ Building executable...');
        execSync('npx electron-builder --config package-build.json --win --x64', { stdio: 'inherit' });

        console.log('🧹 Cleaning up...');
        fs.unlinkSync('package-build.json');

        console.log('✅ Build completed successfully!');
        console.log(`📁 Output directory: ${buildConfig.outputDir}`);
        
        // List built files
        const buildDir = path.resolve(buildConfig.outputDir);
        if (fs.existsSync(buildDir)) {
            const files = fs.readdirSync(buildDir);
            console.log('\n📋 Built files:');
            files.forEach(file => {
                const filePath = path.join(buildDir, file);
                const stats = fs.statSync(filePath);
                const size = (stats.size / 1024 / 1024).toFixed(2);
                console.log(`  - ${file} (${size} MB)`);
            });
        }

        return true;
    } catch (error) {
        console.error('❌ Build failed:', error.message);
        return false;
    }
}

// Run build
buildForMaxRegnerOS().then(success => {
    if (success) {
        console.log('\n🎉 12Bar MaxRegner OS build completed successfully!');
        console.log('🚀 Ready for deployment to MaxRegner OS systems.');
    } else {
        console.log('\n💥 Build failed. Please check the errors above.');
        process.exit(1);
    }
});

