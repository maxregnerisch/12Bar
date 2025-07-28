/**
 * Upload to GoFile.io Script
 * Uploads the built MaxRegner OS executable to GoFile.io
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const FormData = require('form-data');

async function uploadToGoFile(filePath) {
    try {
        console.log('🚀 Uploading to GoFile.io...');
        
        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }

        const form = new FormData();
        form.append('file', fs.createReadStream(filePath));

        const options = {
            hostname: 'store1.gofile.io',
            path: '/uploadFile',
            method: 'POST',
            headers: form.getHeaders()
        };

        return new Promise((resolve, reject) => {
            const req = https.request(options, (res) => {
                let data = '';
                
                res.on('data', (chunk) => {
                    data += chunk;
                });
                
                res.on('end', () => {
                    try {
                        const response = JSON.parse(data);
                        if (response.status === 'ok') {
                            console.log('✅ Upload successful!');
                            console.log('📁 Download URL:', response.data.downloadPage);
                            console.log('🔗 Direct URL:', response.data.directLink);
                            resolve(response.data);
                        } else {
                            reject(new Error(`Upload failed: ${response.message}`));
                        }
                    } catch (error) {
                        reject(new Error(`Failed to parse response: ${error.message}`));
                    }
                });
            });

            req.on('error', (error) => {
                reject(new Error(`Request failed: ${error.message}`));
            });

            form.pipe(req);
        });
    } catch (error) {
        console.error('❌ Upload failed:', error.message);
        throw error;
    }
}

// Find and upload the built executable
async function findAndUpload() {
    const buildDir = path.resolve('../build/maxregner-os');
    
    if (!fs.existsSync(buildDir)) {
        console.log('❌ Build directory not found. Please run "npm run build-maxregner-os" first.');
        return;
    }

    const files = fs.readdirSync(buildDir);
    const exeFile = files.find(file => file.endsWith('.exe'));
    
    if (!exeFile) {
        console.log('❌ No executable file found in build directory.');
        return;
    }

    const filePath = path.join(buildDir, exeFile);
    const fileSize = (fs.statSync(filePath).size / 1024 / 1024).toFixed(2);
    
    console.log(`📦 Found executable: ${exeFile} (${fileSize} MB)`);
    
    try {
        const result = await uploadToGoFile(filePath);
        console.log('\n🎉 12Bar MaxRegner OS uploaded successfully!');
        console.log(`📥 Download: ${result.downloadPage}`);
        return result;
    } catch (error) {
        console.error('💥 Upload failed:', error.message);
    }
}

// Run if called directly
if (require.main === module) {
    findAndUpload();
}

module.exports = { uploadToGoFile, findAndUpload };

