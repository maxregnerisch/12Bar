const { ipcRenderer } = require('electron');
const $ = require('jquery');

// Sample responses for demo purposes
const sampleResponses = {
    "what can you do": "I can help you with various tasks like answering questions, providing information about your device, helping with Windows features, and more. I'm optimized for ARM64 devices to provide a smooth experience while conserving battery life.",
    "tell me about windows 12": "Windows 12 is Microsoft's latest operating system, featuring a redesigned interface with a focus on simplicity and productivity. It includes enhanced AI capabilities through Copilot integration, improved performance on ARM64 devices, and new features like advanced snap layouts and workspace management.",
    "help me with my device": "I'd be happy to help with your device. I can provide information about your hardware, help optimize performance, manage battery life, or troubleshoot issues. What specific aspect of your device would you like assistance with?",
    "default": "I'm here to help! Feel free to ask me any questions about Windows 12, your device, or how to accomplish specific tasks."
};

// Device information
let deviceInfo = null;
let formFactor = null;
let performanceSettings = null;

// Get device information
ipcRenderer.send('get-device-info');
ipcRenderer.send('get-device-form-factor');
ipcRenderer.send('get-performance-settings');

// Listen for device information
ipcRenderer.on('device-info', (_event, info) => {
    deviceInfo = info;
    updateDeviceInfo();
});

ipcRenderer.on('device-form-factor', (_event, factor) => {
    formFactor = factor;
    updateDeviceInfo();
});

ipcRenderer.on('performance-settings', (_event, settings) => {
    performanceSettings = settings;
    updateDeviceInfo();
});

// Update device information in the UI
function updateDeviceInfo() {
    if (deviceInfo && deviceInfo.isArm64) {
        $('.status-text').text('Optimized for ARM64');
        $('body').addClass('arm64-device');
        
        if (deviceInfo.isWin12) {
            $('body').addClass('windows12');
        }
    } else {
        $('.status-text').text('Windows Copilot');
    }
    
    if (formFactor === 'tablet' || formFactor === 'detachable' || formFactor === 'convertible') {
        $('body').addClass('touch-optimized');
    }
    
    if (performanceSettings) {
        if (!performanceSettings.animationsEnabled) {
            $('body').addClass('reduced-animations');
        }
        
        if (performanceSettings.powerSavingMode) {
            $('body').addClass('power-saving');
        }
    }
}

// Handle sending messages
$('#copilot-send').on('click', sendMessage);
$('#copilot-prompt').on('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Handle suggestion chips
$('.suggestion-chip').on('click', function() {
    const text = $(this).text();
    $('#copilot-prompt').val(text);
    sendMessage();
});

// Voice input functionality
let isRecording = false;
$('#copilot-voice').on('click', function() {
    if (isRecording) {
        stopVoiceRecording();
    } else {
        startVoiceRecording();
    }
});

function startVoiceRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        addCopilotMessage("Voice input is not supported on this device.");
        return;
    }
    
    isRecording = true;
    $('.voice-icon').text('⏹');
    $('.copilot-voice').css('background-color', '#E74C3C');
    
    // In a real implementation, this would connect to the Windows 12 speech recognition API
    // For demo purposes, we'll just simulate voice input
    setTimeout(() => {
        stopVoiceRecording();
        $('#copilot-prompt').val("Tell me about Windows 12");
        sendMessage();
    }, 2000);
}

function stopVoiceRecording() {
    isRecording = false;
    $('.voice-icon').text('🎤');
    $('.copilot-voice').css('background-color', '');
}

function sendMessage() {
    const message = $('#copilot-prompt').val().trim();
    if (!message) return;
    
    // Add user message to the chat
    addUserMessage(message);
    
    // Clear input
    $('#copilot-prompt').val('');
    
    // Process the message and get a response
    processMessage(message);
}

function addUserMessage(message) {
    const userAvatar = localStorage.getItem('userImgPath') || 'resc/imgs/default-user.png';
    
    const messageHtml = `
        <div class="copilot-message user">
            <div class="message-avatar">
                <img src="${userAvatar}" alt="User">
            </div>
            <div class="message-content">
                <p>${escapeHtml(message)}</p>
            </div>
        </div>
    `;
    
    $('.copilot-messages').append(messageHtml);
    scrollToBottom();
}

function addCopilotMessage(message) {
    const messageHtml = `
        <div class="copilot-message copilot">
            <div class="message-avatar">
                <img src="resc/imgs/copilot.svg" alt="Copilot">
            </div>
            <div class="message-content">
                <p>${message}</p>
            </div>
        </div>
    `;
    
    $('.copilot-messages').append(messageHtml);
    scrollToBottom();
}

function processMessage(message) {
    // In a real implementation, this would connect to the Windows 12 Copilot API
    // For demo purposes, we'll use sample responses
    
    // Simulate typing delay
    setTimeout(() => {
        let response = '';
        const lowerMessage = message.toLowerCase();
        
        // Check for device-specific queries
        if (lowerMessage.includes('device') || lowerMessage.includes('hardware') || lowerMessage.includes('system')) {
            response = generateDeviceInfoResponse();
        } else {
            // Check for predefined responses
            for (const key in sampleResponses) {
                if (lowerMessage.includes(key)) {
                    response = sampleResponses[key];
                    break;
                }
            }
            
            // Use default response if no match found
            if (!response) {
                response = sampleResponses.default;
            }
        }
        
        addCopilotMessage(response);
    }, 1000);
}

function generateDeviceInfoResponse() {
    if (!deviceInfo) {
        return "I don't have information about your device yet. Please try again in a moment.";
    }
    
    let response = "Here's information about your device:\n\n";
    
    if (deviceInfo.isArm64) {
        response += "• You're running on an ARM64 processor\n";
    } else {
        response += "• You're running on an x64 processor\n";
    }
    
    response += `• Operating System: Windows ${deviceInfo.osVersion}\n`;
    
    if (formFactor) {
        response += `• Device Type: ${formFactor.charAt(0).toUpperCase() + formFactor.slice(1)}\n`;
    }
    
    if (performanceSettings) {
        response += "\nYour current performance settings:\n";
        response += `• Power Saving Mode: ${performanceSettings.powerSavingMode ? 'Enabled' : 'Disabled'}\n`;
        response += `• Animations: ${performanceSettings.animationsEnabled ? 'Enabled' : 'Reduced'}\n`;
        response += `• Background Blur: ${performanceSettings.backgroundBlurEnabled ? 'Enabled' : 'Disabled'}\n`;
    }
    
    return response;
}

function scrollToBottom() {
    const messagesContainer = $('.copilot-messages');
    messagesContainer.scrollTop(messagesContainer[0].scrollHeight);
}

function escapeHtml(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Handle window controls
$('.copilot-minimize').on('click', function() {
    ipcRenderer.send('minimize-copilot');
});

$('.copilot-close').on('click', function() {
    ipcRenderer.send('close-copilot');
});

// Initialize
$(document).ready(function() {
    // Check if we're in dark mode
    const themePreference = localStorage.getItem('themePreference');
    if (themePreference === 'dark-theme') {
        $('body').addClass('dark-theme');
    } else {
        $('body').addClass('light-theme');
    }
});

