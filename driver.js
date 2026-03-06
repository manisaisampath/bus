// === driver.js — GPS sharing for bus driver ===

let isSharing = false, watchId = null, driverMap, driverMarker, busId, updateCount = 0;

async function initDriver() {
    const ok = await requireAuth('driver');
    if (!ok) return;
    initDriverMap();
    await getBusId();
}

function initDriverMap() {
    driverMap = L.map('driver-map').setView([17.9, 83.31], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap', maxZoom: 19
    }).addTo(driverMap);
    // Route polyline
    L.polyline([[17.6868, 83.2185], [17.75, 83.27], [17.83, 83.29], [17.92, 83.34], [18.1170, 83.3956]],
        { color: '#f59e0b', weight: 4, opacity: .5, dashArray: '10,8' }).addTo(driverMap);
}

async function getBusId() {
    const { data } = await db.from('buses').select('id').limit(1).single();
    if (data) busId = data.id;
}

async function toggleSharing() {
    if (!isSharing) await startSharing();
    else stopSharing();
}

async function startSharing() {
    if (!navigator.geolocation) { showToast('Geolocation not supported on this device', 'error'); return; }
    if (!busId) { showToast('Bus not found in database', 'error'); return; }

    isSharing = true;
    updateButtonState(true);

    // Mark bus as active
    await db.from('buses').update({ is_active: true, updated_at: new Date().toISOString() }).eq('id', busId);

    watchId = navigator.geolocation.watchPosition(async (pos) => {
        const { latitude: lat, longitude: lng, accuracy, speed } = pos.coords;

        // Update UI
        document.getElementById('d-lat').textContent = lat.toFixed(6);
        document.getElementById('d-lng').textContent = lng.toFixed(6);
        document.getElementById('d-acc').textContent = `±${Math.round(accuracy)}m`;
        document.getElementById('d-speed').textContent = speed ? `${Math.round(speed * 3.6)} km/h` : 'Stationary';
        document.getElementById('last-sent').textContent = new Date().toLocaleTimeString();
        updateCount++;
        document.getElementById('update-count').textContent = updateCount;

        // Update map
        if (!driverMarker) {
            driverMarker = L.marker([lat, lng], { icon: busMapIcon() }).addTo(driverMap);
        } else {
            driverMarker.setLatLng([lat, lng]);
        }
        driverMap.panTo([lat, lng], { animate: true });

        // Push to Supabase
        await db.from('buses').update({
            current_lat: lat,
            current_lng: lng,
            updated_at: new Date().toISOString()
        }).eq('id', busId);
    },
        (err) => {
            showToast('GPS error: ' + err.message, 'error');
            stopSharing();
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 });

    showToast('Location sharing started! Students can see you now.', 'success');
}

async function stopSharing() {
    isSharing = false;
    if (watchId !== null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    await db.from('buses').update({ is_active: false }).eq('id', busId);
    updateButtonState(false);
    showToast('Location sharing stopped.', 'info');
}

function updateButtonState(sharing) {
    const btn = document.getElementById('share-btn');
    const dot = document.querySelector('.share-indicator') || document.getElementById('share-dot');
    const label = document.getElementById('share-label');
    const headerDot = document.getElementById('share-dot');
    const headerText = document.getElementById('share-status-text');

    if (sharing) {
        btn.className = 'share-btn stop';
        btn.innerHTML = '<span>⏹ Stop Sharing Location</span>';
        document.getElementById('share-indicator').className = 'sharing-pulse';
        label.textContent = 'LIVE';
        label.style.color = '#10b981';
        headerDot.className = 'status-dot online';
        headerText.textContent = 'Sharing Live';
    } else {
        btn.className = 'share-btn start';
        btn.innerHTML = '<span>▶ Start Sharing Location</span>';
        document.getElementById('share-indicator').className = 'not-sharing';
        label.textContent = 'Offline';
        label.style.color = '';
        headerDot.className = 'status-dot offline';
        headerText.textContent = 'Not Sharing';
        document.getElementById('d-lat').textContent = 'Waiting...';
        document.getElementById('d-lng').textContent = 'Waiting...';
    }
}

function busMapIcon() {
    return L.divIcon({
        html: `<div style="background:#f59e0b;width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.3rem;border:3px solid white;box-shadow:0 3px 12px rgba(0,0,0,.5)">🚌</div>`,
        iconSize: [42, 42], iconAnchor: [21, 21], className: ''
    });
}

function showToast(msg, type = 'info') {
    const c = document.getElementById('toasts');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => t.remove(), 4000);
}

// Stop sharing on page close
window.addEventListener('beforeunload', () => { if (isSharing) stopSharing(); });

initDriver();
