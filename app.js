// ==================== GLOBAL STATES & SETUP ====================
let currentRole = 'admin';
let systemLogs = [];
let ledgerBlocks = [];
let chartHistory = [35, 42, 28, 45, 52, 38, 48, 62, 55, 40, 58, 45]; // Initial transaction volumes
let threatHistory = [1, 2, 0, 1, 3, 2, 1, 4, 3, 2, 5, 1]; // Fraud incidents history
let totalInspected = 1248;
let totalBlockedVal = 482500;
let blocklistNodes = new Set(['malicious.attacker@upi', 'phish.link@pay', 'scam.agent@ybl']);

// Keystroke dynamics tracking variables
let keypressTimestamps = [];
let lastKeyTime = 0;
let cadenceTimer = null;
let simulatedCadencePattern = 'normal'; // 'normal', 'suspicious', 'scam'
let activeTransactionData = null;

// ==================== DEFAULTS FOR PRESETS ====================
const PRESETS = {
    normal: {
        location: 'safe',
        payee: 'safe',
        payeeUpi: 'safe.store@pay',
        amount: '1500',
        cadence: 'normal',
        logText: 'Applied Preset: Normal standard payment. Trusted parameters.'
    },
    suspicious: {
        location: 'warning',
        payee: 'warning',
        payeeUpi: 'new.merchant82@pay',
        amount: '12500',
        cadence: 'suspicious',
        logText: 'Applied Preset: Travel Location flag & high amount. Biometric step-up simulator prepped.'
    },
    scam: {
        location: 'danger',
        payee: 'danger',
        payeeUpi: 'scam.agent@ybl',
        amount: '85000',
        cadence: 'scam',
        logText: 'Applied Preset: Coached Social Engineering attack. Suspicious typing delays & blacklisted payee.'
    }
};

// ==================== INITIALIZATION ====================
window.onload = function() {
    initLedger();
    renderCharts();
    startBackgroundTraffic();
    
    // Wire typing listeners to capture cadence
    const upiInput = document.getElementById('payee-upi');
    const amountInput = document.getElementById('pay-amount');
    
    if(upiInput) {
        upiInput.addEventListener('keydown', recordKeyStroke);
    }
    if(amountInput) {
        amountInput.addEventListener('keydown', recordKeyStroke);
    }
};

// ==================== AUTHENTICATION MODULE ====================
function selectRole(role) {
    currentRole = role;
    document.getElementById('role-admin').classList.remove('active');
    document.getElementById('role-user').classList.remove('active');
    
    const emailField = document.getElementById('auth-email');
    
    if (role === 'admin') {
        document.getElementById('role-admin').classList.add('active');
        emailField.value = 'analyst.alpha@finflip.net';
        writeLog('Switching auth mode: Administrator Console', 'accent');
    } else {
        document.getElementById('role-user').classList.add('active');
        emailField.value = 'user.beta@upimail.in';
        writeLog('Switching auth mode: UPI Device Simulator', 'accent');
    }
}

function handleLogin() {
    const email = document.getElementById('auth-email').value;
    writeLog(`Authenticating credentials for ${email}...`, 'info');
    
    setTimeout(() => {
        document.getElementById('auth-page').classList.add('hidden');
        document.getElementById('dashboard-container').classList.add('visible');
        
        // Customize greeting based on role
        const roleLabel = currentRole === 'admin' ? 'SOC Admin (analyst.alpha)' : 'Simulated User (user.beta)';
        document.getElementById('active-user-badge').innerText = `Role: ${roleLabel}`;
        
        writeLog(`Authorization Successful. Token granted for ${currentRole.toUpperCase()}`, 'success');
        writeLog('Interfacing real-time behavior analytics layer...', 'success');
        recalculateRiskRealTime();
    }, 800);
}

function handleLogout() {
    document.getElementById('dashboard-container').classList.remove('visible');
    document.getElementById('auth-page').classList.remove('hidden');
    writeLog('Session terminated. Disconnected from interceptor.', 'warn');
}

// ==================== LOGGING UTILITY ====================
function writeLog(message, type = 'info') {
    const terminal = document.getElementById('log-terminal');
    if (!terminal) return;
    
    const timestamp = new Date().toLocaleTimeString();
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.innerHTML = `<span style="color: var(--text-dark);">${timestamp}</span> ${message}`;
    
    terminal.appendChild(entry);
    terminal.scrollTop = terminal.scrollHeight;
}

// ==================== TYPING CADENCE ANALYZER ====================
function recordKeyStroke(e) {
    // Ignore function keys, shifts, tabs
    if(e.key.length > 1 && e.key !== 'Backspace') return;
    
    const now = performance.now();
    if (lastKeyTime > 0) {
        const interval = now - lastKeyTime;
        // Cap interval at 1.5 seconds to avoid idle times
        if (interval < 1500) {
            keypressTimestamps.push(interval);
            if(keypressTimestamps.length > 15) {
                keypressTimestamps.shift(); // Keep moving window
            }
            visualizeCadence();
            analyzeKeystrokeCadence();
        }
    }
    lastKeyTime = now;
}

function handleTypingCadence(e) {
    // Triggers custom behaviors if presets are not overriding
    if (cadenceTimer) clearTimeout(cadenceTimer);
    
    cadenceTimer = setTimeout(() => {
        // Reset key stroke tracker after typing stops
        lastKeyTime = 0;
    }, 2000);
}

function visualizeCadence() {
    const container = document.getElementById('cadence-bar-display');
    if(!container) return;
    
    container.innerHTML = '';
    const maxBarCount = 12;
    const items = keypressTimestamps.slice(-maxBarCount);
    
    items.forEach(time => {
        const node = document.createElement('div');
        node.className = 'cadence-node';
        
        // Map interval to a width/color representation
        // Short intervals = fast typing. Staggered intervals = slow/uneven typing.
        let widthPercent = Math.max(10, Math.min(90, (time / 800) * 100));
        node.style.width = `${widthPercent}%`;
        
        if (time > 450) {
            node.style.backgroundColor = 'var(--danger)'; // Major hesitation
        } else if (time > 200) {
            node.style.backgroundColor = 'var(--warning)'; // Deliberation
        } else {
            node.style.backgroundColor = 'var(--primary)'; // Fast/Normal flow
        }
        container.appendChild(node);
    });
}

function analyzeKeystrokeCadence() {
    if (keypressTimestamps.length < 4) return;
    
    // Calculate mean delay and variance
    const sum = keypressTimestamps.reduce((a, b) => a + b, 0);
    const mean = sum / keypressTimestamps.length;
    const variance = keypressTimestamps.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / keypressTimestamps.length;
    const stdDev = Math.sqrt(variance);
    
    const label = document.getElementById('cadence-status');
    
    // Coached scams present high speed variance (reading details from screen or phone)
    // Bot inputs present near 0 stdDev and very low mean speed
    if (mean < 35 && stdDev < 8) {
        label.innerText = 'Suspicious (Script/Bot Device)';
        label.style.color = 'var(--danger)';
        simulatedCadencePattern = 'suspicious';
    } else if (stdDev > 160 || mean > 400) {
        label.innerText = 'Hesitant (Possible Scam Call)';
        label.style.color = 'var(--warning)';
        simulatedCadencePattern = 'scam';
    } else {
        label.innerText = 'Regular (Human)';
        label.style.color = 'var(--safe)';
        simulatedCadencePattern = 'normal';
    }
    
    recalculateRiskRealTime();
}

// ==================== SIMULATOR PRESET APPLICATION ====================
function applyPreset(presetName) {
    const preset = PRESETS[presetName];
    if(!preset) return;
    
    // Update preset buttons active class
    document.getElementById('preset-normal').classList.remove('active');
    document.getElementById('preset-suspicious').classList.remove('active');
    document.getElementById('preset-scam').classList.remove('active');
    document.getElementById(`preset-${presetName}`).classList.add('active');
    
    // Set simulator select values
    document.getElementById('sim-location').value = preset.location;
    document.getElementById('sim-payee-profile').value = preset.payee;
    
    // Set text fields
    document.getElementById('payee-upi').value = preset.payeeUpi;
    document.getElementById('pay-amount').value = preset.amount;
    
    // Adjust mock cadence
    simulatedCadencePattern = preset.cadence;
    keypressTimestamps = [];
    const label = document.getElementById('cadence-status');
    const container = document.getElementById('cadence-bar-display');
    
    if (preset.cadence === 'normal') {
        label.innerText = 'Regular (Human)';
        label.style.color = 'var(--safe)';
        keypressTimestamps = [120, 150, 110, 130, 140];
    } else if (preset.cadence === 'suspicious') {
        label.innerText = 'Suspicious (Bot Injection)';
        label.style.color = 'var(--warning)';
        keypressTimestamps = [15, 10, 18, 12, 14];
    } else {
        label.innerText = 'Extreme Hesitation (Coached)';
        label.style.color = 'var(--danger)';
        keypressTimestamps = [650, 210, 780, 190, 840];
    }
    
    visualizeCadence();
    writeLog(preset.logText, presetName === 'normal' ? 'success' : presetName === 'suspicious' ? 'warn' : 'error');
    
    recalculateRiskRealTime();
}

// ==================== RISK CRITERIA & REALTIME SCORE CALCULATOR ====================
function recalculateRiskRealTime() {
    const locVal = document.getElementById('sim-location').value;
    const payeeVal = document.getElementById('sim-payee-profile').value;
    const upiInputVal = document.getElementById('payee-upi').value.trim();
    
    let locationRisk = 0;
    let payeeRisk = 0;
    let cadenceRisk = 0;
    
    // 1. Evaluate Location Anomaly Risk
    if (locVal === 'warning') locationRisk = 25;
    if (locVal === 'danger') locationRisk = 50;
    
    // 2. Evaluate Payee Reputation Risk
    if (payeeVal === 'warning') payeeRisk = 35;
    if (payeeVal === 'danger') payeeRisk = 95;
    
    // Check if the input UPI is inside our actual ledger blocklist
    if (blocklistNodes.has(upiInputVal)) {
        payeeRisk = 95;
        document.getElementById('sim-payee-profile').value = 'danger';
    }
    
    // 3. Evaluate Typing Cadence Risk
    if (simulatedCadencePattern === 'suspicious') cadenceRisk = 30;
    if (simulatedCadencePattern === 'scam') cadenceRisk = 50;
    
    // Compile weights
    const totalRisk = Math.min(100, locationRisk + payeeRisk + cadenceRisk);
    
    // Update SOC Gauge Indicators
    updateRiskDial(totalRisk);
    
    // Update breakdown stats
    document.getElementById('stat-typing-anomaly').innerText = `${cadenceRisk * 2}%`;
    document.getElementById('stat-location-anomaly').innerText = `${locationRisk * 2}%`;
    
    let trustScore = 100 - payeeRisk;
    document.getElementById('stat-payee-trust').innerText = `${trustScore}%`;
    
    return totalRisk;
}

function updateRiskDial(score) {
    const fill = document.getElementById('gauge-indicator');
    const valText = document.getElementById('risk-score-value');
    const ratingText = document.getElementById('risk-rating');
    
    if(!fill) return;
    
    // Circumference = 2 * PI * r = 2 * 3.14159 * 60 = 377
    const circumference = 377;
    const offset = circumference - (score / 100) * circumference;
    fill.style.strokeDashoffset = offset;
    
    valText.innerText = score;
    
    // Ratings logic
    if (score < 40) {
        ratingText.innerText = 'SAFE';
        ratingText.style.color = 'var(--safe)';
    } else if (score < 75) {
        ratingText.innerText = 'SUSPICIOUS';
        ratingText.style.color = 'var(--warning)';
    } else {
        ratingText.innerText = 'HIGH THREAT';
        ratingText.style.color = 'var(--danger)';
    }
}

// ==================== TRANSACTION HANDLER ====================
function initiateTransaction() {
    const upi = document.getElementById('payee-upi').value.trim();
    const amount = parseFloat(document.getElementById('pay-amount').value) || 0;
    
    if (!upi) {
        alert('Please specify recipient UPI address');
        return;
    }
    if (amount <= 0) {
        alert('Invalid transfer amount');
        return;
    }
    
    // Calculate final scoring
    const score = recalculateRiskRealTime();
    
    // Disable primary button temporarily to avoid clicks during MFA
    const payBtn = document.getElementById('pay-button');
    payBtn.disabled = true;
    payBtn.innerText = 'Intercepting...';
    
    activeTransactionData = { upi, amount, score };
    
    writeLog(`[INTERCEPT] Incoming UPI Request: ₹${amount.toLocaleString()} ➔ "${upi}"`, 'info');
    writeLog(`[MIDDLEWARE] Running real-time telemetry extraction (cadence, node trust, IP verification)...`, 'info');
    
    setTimeout(() => {
        writeLog(`[MIDDLEWARE] Risk Assessment calculated: Score ${score}/100`, score < 40 ? 'success' : score < 75 ? 'warn' : 'error');
        
        if (score < 40) {
            // Safe transaction path
            executeFinalTransaction('APPROVED');
        } else if (score < 75) {
            // Medium risk: step-up biometric prompt
            writeLog(`[MIDDLEWARE] Freeze applied. Triggering Step-Up Biometric Authentication.`, 'warn');
            document.getElementById('mfa-biometric').classList.add('active');
        } else {
            // High risk: scam-coached warning prompt
            writeLog(`[MIDDLEWARE] CRITICAL: Transaction held. Deploying Cognitive Scam Shield quiz to bypass social engineering risk.`, 'error');
            document.getElementById('mfa-cognitive').classList.add('active');
        }
    }, 1200);
}

function simulateBiometricSuccess() {
    writeLog('[MFA] Biometric key scanned successfully. Verification match 100%.', 'success');
    document.getElementById('mfa-biometric').classList.remove('active');
    
    setTimeout(() => {
        executeFinalTransaction('APPROVED_OVERRIDE');
    }, 500);
}

function handleScamShield(isCoached) {
    document.getElementById('mfa-cognitive').classList.remove('active');
    
    if (isCoached) {
        writeLog('[MFA] Scam confirmation received! User reported phone coaching pressure.', 'error');
        executeFinalTransaction('BLOCKED_FRAUD');
    } else {
        writeLog('[MFA] User bypassed cognitive shield warning manually.', 'warn');
        executeFinalTransaction('APPROVED_BYPASS');
    }
}

function cancelTransaction() {
    document.getElementById('mfa-biometric').classList.remove('active');
    document.getElementById('mfa-cognitive').classList.remove('active');
    
    writeLog('[TRANSACTION] User aborted payment request.', 'warn');
    
    const payBtn = document.getElementById('pay-button');
    payBtn.disabled = false;
    payBtn.innerText = 'Pay Safely';
}

function executeFinalTransaction(status) {
    const payBtn = document.getElementById('pay-button');
    payBtn.disabled = false;
    payBtn.innerText = 'Pay Safely';
    
    const overlay = document.getElementById('mfa-result');
    const box = document.getElementById('result-box');
    overlay.classList.add('active');
    
    // Clear keystrokes for safety
    keypressTimestamps = [];
    
    let resultHTML = '';
    
    if (status === 'APPROVED' || status === 'APPROVED_OVERRIDE' || status === 'APPROVED_BYPASS') {
        totalInspected++;
        document.getElementById('metric-inspected').innerText = totalInspected.toLocaleString();
        
        resultHTML = `
            <div style="font-size: 50px; color: var(--safe); margin-bottom: 16px;">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h3 class="mfa-title" style="color: var(--safe);">Transfer Successful</h3>
            <p class="mfa-desc">₹${activeTransactionData.amount} sent to ${activeTransactionData.upi}. Status: Settled.</p>
            <button class="btn-primary" style="background: var(--safe); width: 100%; color: #000;" onclick="closeResultOverlay()">Done</button>
        `;
        writeLog(`[TRANSACTION] Cleared. Settlement of ₹${activeTransactionData.amount} complete.`, 'success');
        
        // Push positive transaction to metrics list
        chartHistory.push(chartHistory.shift() + 1);
        threatHistory.push(threatHistory.shift());
        renderCharts();
        
    } else if (status === 'BLOCKED_FRAUD') {
        // Increment metrics
        totalBlockedVal += activeTransactionData.amount;
        document.getElementById('metric-blocked').innerText = `₹${totalBlockedVal.toLocaleString()}`;
        
        resultHTML = `
            <div style="font-size: 50px; color: var(--danger); margin-bottom: 16px;">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </div>
            <h3 class="mfa-title" style="color: var(--danger);">Transaction Blocked</h3>
            <p class="mfa-desc">Middleware frozen: Potential scam detected. Node has been reported and blocked network-wide.</p>
            <button class="btn-primary" style="background: var(--danger); width: 100%; color: #fff;" onclick="closeResultOverlay()">Acknowledge</button>
        `;
        writeLog(`[MIDDLEWARE] Scammed Node Reported! Freezing outbound channel. Blocklisted "${activeTransactionData.upi}".`, 'error');
        
        // Propagate to Distributed Ledger
        publishToLedger(activeTransactionData.upi);
        
        // Push negative incident to charts
        chartHistory.push(chartHistory.shift());
        threatHistory.push(threatHistory.shift() + 1);
        renderCharts();
    }
    
    box.innerHTML = resultHTML;
}

function closeResultOverlay() {
    document.getElementById('mfa-result').classList.remove('active');
    activeTransactionData = null;
    applyPreset('normal'); // reset preset to normal
}

// ==================== DISTRIBUTED LEDGER ENGINE ====================
function initLedger() {
    const ledger = document.getElementById('ledger-stream');
    if(!ledger) return;
    
    // Create initial genesis / historical scam blocks
    const nodes = Array.from(blocklistNodes);
    
    // Add Genesis block
    ledgerBlocks.push({
        id: 'GENESIS',
        hash: '0x000000000000000000',
        flaggedNode: 'NETWORK_INITIALIZER',
        reason: 'SYSTEM_ROOT'
    });
    
    nodes.forEach((node, i) => {
        ledgerBlocks.push({
            id: `BLK-#0${104 + i}`,
            hash: `0x${Math.random().toString(16).substring(2, 10).toUpperCase()}`,
            flaggedNode: node,
            reason: i % 2 === 0 ? 'Phishing Node' : 'Coached Scam Wallet'
        });
    });
    
    renderLedger();
}

function renderLedger() {
    const container = document.getElementById('ledger-stream');
    if(!container) return;
    
    container.innerHTML = '';
    
    ledgerBlocks.forEach((block, i) => {
        const isMalicious = block.id !== 'GENESIS';
        
        const blockDiv = document.createElement('div');
        blockDiv.className = `ledger-block ${isMalicious ? 'malicious' : 'genesis'}`;
        
        blockDiv.innerHTML = `
            <div class="ledger-block-header">
                <span>Block</span>
                <span>${block.id}</span>
            </div>
            <div class="ledger-row"><strong>Hash:</strong> <span class="ledger-hash">${block.hash}</span></div>
            <div class="ledger-row"><strong>Node:</strong> ${block.flaggedNode}</div>
            <div class="ledger-row"><strong>Tag:</strong> ${block.reason}</div>
        `;
        
        container.appendChild(blockDiv);
        
        // Add arrow if it's not the last block
        if (i < ledgerBlocks.length - 1) {
            const arrow = document.createElement('div');
            arrow.className = 'ledger-arrow';
            arrow.innerHTML = '➔';
            container.appendChild(arrow);
        }
    });
    
    // Auto-scroll ledger to end
    container.scrollLeft = container.scrollWidth;
}

function publishToLedger(flaggedNode) {
    if (blocklistNodes.has(flaggedNode)) {
        writeLog(`Node "${flaggedNode}" is already documented in the ledger database.`, 'info');
        return;
    }
    
    blocklistNodes.add(flaggedNode);
    document.getElementById('metric-ledger-count').innerText = blocklistNodes.size + 380; // Add simulated offset
    
    const newBlockId = `BLK-#0${104 + blocklistNodes.size}`;
    const newHash = `0x${Math.random().toString(16).substring(2, 10).toUpperCase()}`;
    
    ledgerBlocks.push({
        id: newBlockId,
        hash: newHash,
        flaggedNode: flaggedNode,
        reason: 'Social Eng Scam'
    });
    
    writeLog(`[LEDGER] Autonomous Block Consensus reached. Appended ${newBlockId}.`, 'success');
    
    renderLedger();
}

// ==================== DASHBOARD CHARTS MODULE ====================
function renderCharts() {
    const container = document.getElementById('bar-chart-container');
    if(!container) return;
    
    container.innerHTML = '';
    
    const maxVal = Math.max(...chartHistory);
    
    chartHistory.forEach((value, i) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'bar-chart-bar';
        
        // Calculate height
        const heightPercent = maxVal > 0 ? (value / maxVal) * 90 : 10;
        wrapper.style.height = `${heightPercent}%`;
        
        // Dynamic tooltip/title
        wrapper.title = `Inspected: ${value} transactions`;
        
        // Highlight bars with higher threat incidents in crimson
        const incidentCount = threatHistory[i];
        if (incidentCount > 2) {
            wrapper.style.background = 'linear-gradient(to top, var(--danger-glow), var(--danger))';
            wrapper.style.boxShadow = '0 0 10px rgba(255, 0, 85, 0.4)';
        } else if (incidentCount > 0) {
            wrapper.style.background = 'linear-gradient(to top, var(--warning-glow), var(--warning))';
        }
        
        container.appendChild(wrapper);
    });
}

// ==================== BACKGROUND TRAFFIC SIMULATOR ====================
function startBackgroundTraffic() {
    // Generate background payments to demonstrate dashboard telemetry and system liveliness
    setInterval(() => {
        // Skip if user is actively doing something or looking at MFA overlays
        const biometricOverlay = document.getElementById('mfa-biometric');
        const cognitiveOverlay = document.getElementById('mfa-cognitive');
        const resultOverlay = document.getElementById('mfa-result');
        const authPage = document.getElementById('auth-page');
        
        if (
            (biometricOverlay && biometricOverlay.classList.contains('active')) ||
            (cognitiveOverlay && cognitiveOverlay.classList.contains('active')) ||
            (resultOverlay && resultOverlay.classList.contains('active')) ||
            (authPage && !authPage.classList.contains('hidden'))
        ) {
            return;
        }
        
        // Run simulated background checking
        totalInspected += Math.floor(Math.random() * 3) + 1;
        document.getElementById('metric-inspected').innerText = totalInspected.toLocaleString();
        
        // Randomly simulate block incident (2% chance)
        const isIncident = Math.random() < 0.02;
        
        if (isIncident) {
            const scamUPIs = ['fast.loot@okaxis', 'claim.prize@upi', 'refund.service@paytm', 'telecom.kyc@upi'];
            const randomScamNode = scamUPIs[Math.floor(Math.random() * scamUPIs.length)];
            const scamAmt = Math.floor(Math.random() * 8) * 10000 + 5000;
            
            writeLog(`[INTERCEPT] Incident Detected: Intercepted high risk transaction to "${randomScamNode}"`, 'warn');
            writeLog(`[MIDDLEWARE] Scoring matches known behavioral phishing signatures. Transaction frozen.`, 'warn');
            
            setTimeout(() => {
                totalBlockedVal += scamAmt;
                document.getElementById('metric-blocked').innerText = `₹${totalBlockedVal.toLocaleString()}`;
                writeLog(`[MIDDLEWARE] Core automated recovery complete: ₹${scamAmt.toLocaleString()} returned. Blacklist propagated.`, 'error');
                publishToLedger(randomScamNode);
                
                chartHistory.push(chartHistory.shift());
                threatHistory.push(threatHistory.shift() + 1);
                renderCharts();
            }, 1000);
        } else {
            // Shift charts regular traffic
            chartHistory.push(chartHistory.shift() + 1);
            threatHistory.push(threatHistory.shift());
            renderCharts();
        }
        
    }, 7000);
}
