// === student.js — Live bus tracking for students ===

const VIZAG = [17.6868, 83.2185];
const VIZIANAGARAM = [18.1170, 83.3956];
const MAP_CENTER = [17.9, 83.31];

let map, busMarker, busCircle, studentMarker, prevPos = null, studentPos = null, channel;

async function initStudent() {
    const ok = await requireAuth('student');
    if (!ok) return;

    // Show student info
    const profile = JSON.parse(localStorage.getItem('studentProfile') || '{}');
    document.getElementById('stu-name').textContent = profile.name || 'Student';
    document.getElementById('stu-roll').textContent = profile.roll_no || '';
    document.getElementById('header-name').textContent = profile.name || 'Student';

    initMap();
    await loadBusData();
    subscribeRealtime();
    trackStudentLocation(); // show student's own position on map
}

function initMap() {
    map = L.map('map', { zoomControl: true }).setView(MAP_CENTER, 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19
    }).addTo(map);

    // Draw route polyline
    const route = [VIZAG, [17.75, 83.27], [17.83, 83.29], [17.92, 83.34], VIZIANAGARAM];
    L.polyline(route, { color: '#f59e0b', weight: 4, opacity: 0.55, dashArray: '10, 8' }).addTo(map);

    // Endpoint markers
    L.marker(VIZAG, { icon: stopIcon('🏫') }).addTo(map).bindPopup('<b>Visakhapatnam</b><br>College Start');
    L.marker(VIZIANAGARAM, { icon: stopIcon('🏫') }).addTo(map).bindPopup('<b>Vizianagaram</b><br>End Stop');
}

function stopIcon(emoji) {
    return L.divIcon({
        html: `<div style="font-size:20px;text-align:center;line-height:1">${emoji}</div>`,
        iconSize: [28, 28], className: ''
    });
}

function busIcon() {
    return L.divIcon({
        html: `<div style="background:#f59e0b;width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.3rem;border:3px solid white;box-shadow:0 3px 12px rgba(0,0,0,.5)">🚌</div>`,
        iconSize: [42, 42], iconAnchor: [21, 21], className: ''
    });
}

function studentIcon() {
    return L.divIcon({
        html: `<div style="background:#3b82f6;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.1rem;border:3px solid white;box-shadow:0 3px 12px rgba(59,130,246,.6)">👤</div>`,
        iconSize: [38, 38], iconAnchor: [19, 19], className: ''
    });
}

function trackStudentLocation() {
    if (!navigator.geolocation) {
        showToast('GPS not supported on this device', 'error');
        return;
    }
    navigator.geolocation.watchPosition(
        (pos) => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            studentPos = { lat, lng };

            // Place / move student marker
            if (!studentMarker) {
                studentMarker = L.marker([lat, lng], { icon: studentIcon() }).addTo(map);
                studentMarker.bindPopup('<b>Your Location 📍</b><br>This is where you are');
            } else {
                studentMarker.setLatLng([lat, lng]);
            }

            // Update distance to bus
            updateDistanceToBus(lat, lng);
        },
        (err) => { console.warn('Student GPS error:', err.message); },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
}

function updateDistanceToBus(sLat, sLng) {
    if (!busMarker) return;
    const busLatLng = busMarker.getLatLng();
    const distM = map.distance([sLat, sLng], [busLatLng.lat, busLatLng.lng]);
    const distText = distM < 1000 ? `${Math.round(distM)} m away` : `${(distM / 1000).toFixed(1)} km away`;
    const el = document.getElementById('dist-to-bus');
    if (el) el.textContent = distText;
}

async function loadBusData() {
    const { data: bus, error } = await db.from('buses').select('*').limit(1).single();
    if (error || !bus) {
        document.getElementById('bus-status-text').textContent = 'No bus data';
        return;
    }
    updateBusUI(bus);
}

function updateBusUI(bus) {
    const lat = bus.current_lat, lng = bus.current_lng;
    const active = bus.is_active;

    document.getElementById('bus-name').textContent = bus.name || 'College Bus 1';
    document.getElementById('driver-name').textContent = bus.driver_name || '—';
    document.getElementById('bus-status-text').textContent = active ? '🟢 On Route' : '🔴 Not Active';
    document.getElementById('bus-coords').textContent = `${lat?.toFixed(5)}, ${lng?.toFixed(5)}`;
    document.getElementById('last-update').textContent = 'Last update: ' + new Date(bus.updated_at).toLocaleTimeString();

    const dot = document.getElementById('bus-dot');
    dot.className = 'status-dot ' + (active ? 'online' : 'offline');

    // Speed estimate
    if (prevPos && active) {
        const d = map.distance([prevPos.lat, prevPos.lng], [lat, lng]);
        const t = (new Date() - prevPos.time) / 1000 / 3600;
        const speed = t > 0 ? Math.round(d / 1000 / t) : 0;
        document.getElementById('speed-display').textContent = Math.min(speed, 120);
    } else {
        document.getElementById('speed-display').textContent = active ? '—' : '0';
    }

    if (lat && lng) {
        prevPos = { lat, lng, time: new Date() };
        if (!busMarker) {
            busMarker = L.marker([lat, lng], { icon: busIcon() }).addTo(map);
            busMarker.bindPopup(`<b>${bus.name}</b><br>Driver: ${bus.driver_name}`);
            busCircle = L.circle([lat, lng], { color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.08, radius: 300 }).addTo(map);
        } else {
            busMarker.setLatLng([lat, lng]);
            busCircle.setLatLng([lat, lng]);
        }
        if (active) map.panTo([lat, lng], { animate: true, duration: 1.5 });
    }
}

function subscribeRealtime() {
    channel = db.channel('bus-live')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'buses' }, payload => {
            updateBusUI(payload.new);
            showToast('Bus location updated 📍', 'info');
        })
        .subscribe();
}

function showToast(msg, type = 'info') {
    const c = document.getElementById('toasts');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => t.remove(), 3000);
}

initStudent();
