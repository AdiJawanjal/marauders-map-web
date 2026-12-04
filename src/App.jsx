import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  EyeOff,
  LocateFixed,
  LocateOff,
  Navigation,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import LockScreen from './components/LockScreen.jsx';
import SortingCeremony from './components/SortingCeremony.jsx';
import TrustedCircleModal from './components/TrustedCircleModal.jsx';
import ParchmentMap from './components/ParchmentMap.jsx';
import { SpiritAnimalIcon } from './components/ParchmentIcons.jsx';
import { DEFAULT_PROFILE, getHouseById } from './lib/lore.js';
import {
  PUBLIC_REALM_CREDS,
  deriveWaxSealKey,
  sealPayload,
  unsealPayload,
} from './lib/waxSealCrypto.js';
import {
  playMischiefManagedSound,
  playSpellRevealSound,
  startBackgroundMusic,
  stopBackgroundMusic,
  syncBackgroundMusic,
} from './lib/soundEffects.js';

const STORAGE_PROFILE_KEY = 'marauders_profile_v1';
const STORAGE_CIRCLE_KEY = 'marauders_circle_v1';
const SESSION_CLIENT_ID_KEY = 'marauders_session_client_id_v1';

function loadStoredProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadInitialCircle() {
  if (typeof window !== 'undefined' && window.location.hash) {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const hashCircle = params.get('circle');
    const hashSeal = params.get('seal');
    if (hashCircle && hashSeal) {
      const code = hashCircle.trim().toUpperCase();
      return {
        circleCode: code,
        waxSealSecret: hashSeal.trim(),
        isPrivate: code !== PUBLIC_REALM_CREDS.circleCode,
      };
    }
  }
  try {
    const raw = localStorage.getItem(STORAGE_CIRCLE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.isPrivate && parsed.circleCode && parsed.waxSealSecret) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  try {
    localStorage.setItem(STORAGE_CIRCLE_KEY, JSON.stringify(PUBLIC_REALM_CREDS));
  } catch {
    // ignore
  }
  return PUBLIC_REALM_CREDS;
}

function getOrCreateClientId() {
  try {
    // Use sessionStorage so two tabs in the same browser act as distinct Marauders
    const existing = sessionStorage.getItem(SESSION_CLIENT_ID_KEY);
    if (existing) return existing;
    const id =
      globalThis.crypto?.randomUUID?.() ||
      `marauder-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_CLIENT_ID_KEY, id);
    return id;
  } catch {
    return `marauder-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function formatClockTime(ts) {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function App() {
  const [clientId] = useState(getOrCreateClientId);
  const [profile, setProfile] = useState(loadStoredProfile);
  const [circleCreds, setCircleCreds] = useState(loadInitialCircle);

  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [wasMischiefManaged, setWasMischiefManaged] = useState(false);

  const [showSorting, setShowSorting] = useState(false);
  const [showCircleModal, setShowCircleModal] = useState(false);
  const [showRoster, setShowRoster] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [isSharingLocation, setIsSharingLocation] = useState(true);
  const [gpsAttemptNonce, setGpsAttemptNonce] = useState(0);
  const [gpsStatus, setGpsStatus] = useState('Awaiting location permission...');
  const [gpsError, setGpsError] = useState('');

  const [selfPos, setSelfPos] = useState(null);
  const [focusTarget, setFocusTarget] = useState(null);
  const [peersMap, setPeersMap] = useState({});
  const [memberCount, setMemberCount] = useState(1);
  const [wsStatus, setWsStatus] = useState('dormant');
  const [lastEncryptedPacket, setLastEncryptedPacket] = useState(null);

  const wsRef = useRef(null);
  const waxKeyRef = useRef(null);
  const waxKeyPromiseRef = useRef(null);
  const latestSelfPosRef = useRef(null);
  const latestProfileRef = useRef(profile);
  const isSharingRef = useRef(isSharingLocation);
  const hasCenteredSelfRef = useRef(false);
  const hasCenteredPeerRef = useRef(false);

  useEffect(() => {
    latestSelfPosRef.current = selfPos;
  }, [selfPos]);

  useEffect(() => {
    latestProfileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    isSharingRef.current = isSharingLocation;
  }, [isSharingLocation]);

  useEffect(() => {
    if (isMapOpen) {
      syncBackgroundMusic(soundEnabled);
    }
  }, [soundEnabled, isMapOpen]);

  // Derive AES-GCM key whenever circle credentials change
  useEffect(() => {
    let cancelled = false;
    waxKeyRef.current = null;
    const promise = deriveWaxSealKey(circleCreds.waxSealSecret, circleCreds.circleCode)
      .then((key) => {
        if (!cancelled) {
          waxKeyRef.current = key;
        }
        return key;
      })
      .catch(() => null);

    waxKeyPromiseRef.current = promise;

    try {
      localStorage.setItem(STORAGE_CIRCLE_KEY, JSON.stringify(circleCreds));
    } catch {
      // ignore
    }
    return () => {
      cancelled = true;
    };
  }, [circleCreds]);

  // Persist profile changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  const getWaxKey = useCallback(async () => {
    if (waxKeyRef.current) return waxKeyRef.current;
    if (waxKeyPromiseRef.current) return waxKeyPromiseRef.current;
    return null;
  }, []);

  const sendSealedPosition = useCallback(
    async (pos, currentProfile) => {
      const ws = wsRef.current;
      const key = await getWaxKey();
      if (
        !ws ||
        ws.readyState !== WebSocket.OPEN ||
        !key ||
        !isMapOpen ||
        !isSharingRef.current ||
        !pos
      ) {
        return;
      }

      const activeProfile = currentProfile || latestProfileRef.current;
      const payload = {
        name: activeProfile.name,
        house: activeProfile.house,
        spiritAnimal: activeProfile.spiritAnimal,
        inkColor: activeProfile.inkColor,
        lat: pos.lat,
        lng: pos.lng,
        heading: pos.heading ?? null,
        accuracy: pos.accuracy ?? null,
        ts: Date.now(),
      };

      const sealed = await sealPayload(key, payload);
      setLastEncryptedPacket(sealed);
      ws.send(
        JSON.stringify({
          type: 'WAX_SEAL_UPDATE',
          circleCode: circleCreds.circleCode,
          clientId,
          iv: sealed.iv,
          ciphertext: sealed.ciphertext,
        })
      );
    },
    [circleCreds.circleCode, clientId, getWaxKey, isMapOpen]
  );

  // WebSocket lifecycle while map is unlocked
  useEffect(() => {
    if (!isMapOpen) {
      setWsStatus('dormant');
      return undefined;
    }

    let closedIntentionally = false;
    let reconnectTimer = null;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      setWsStatus('connecting');
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsStatus('connected');
        ws.send(
          JSON.stringify({
            type: 'JOIN_CIRCLE',
            circleCode: circleCreds.circleCode,
            clientId,
          })
        );
      };

      ws.onmessage = async (event) => {
        try {
          const msg = JSON.parse(event.data);
          const key = await getWaxKey();

          if (msg.type === 'CIRCLE_JOINED') {
            setMemberCount(msg.memberCount || 1);
            if (Array.isArray(msg.peers) && key) {
              const nextPeers = {};
              for (const p of msg.peers) {
                const decrypted = await unsealPayload(key, p.iv, p.ciphertext);
                if (decrypted) {
                  nextPeers[p.clientId] = { id: p.clientId, ...decrypted };
                }
              }
              setPeersMap(nextPeers);

              // If we don't have our own GPS fix yet, center on the first shared peer
              const firstPeer = Object.values(nextPeers)[0];
              if (firstPeer && !latestSelfPosRef.current && !hasCenteredPeerRef.current) {
                hasCenteredPeerRef.current = true;
                setFocusTarget({ lat: firstPeer.lat, lng: firstPeer.lng, ts: Date.now() });
              }
            }
            if (latestSelfPosRef.current && isSharingRef.current) {
              sendSealedPosition(latestSelfPosRef.current, latestProfileRef.current);
            }
          } else if (msg.type === 'CIRCLE_PRESENCE') {
            setMemberCount(msg.memberCount || 1);
            // Re-broadcast our live position so newly joined circle members get us immediately
            if (latestSelfPosRef.current && isSharingRef.current) {
              sendSealedPosition(latestSelfPosRef.current, latestProfileRef.current);
            }
          } else if (msg.type === 'PEER_SEALED_UPDATE') {
            if (!key) return;
            const decrypted = await unsealPayload(key, msg.iv, msg.ciphertext);
            if (decrypted) {
              setPeersMap((prev) => ({
                ...prev,
                [msg.clientId]: { id: msg.clientId, ...decrypted },
              }));
              if (!latestSelfPosRef.current && !hasCenteredPeerRef.current) {
                hasCenteredPeerRef.current = true;
                setFocusTarget({ lat: decrypted.lat, lng: decrypted.lng, ts: Date.now() });
              }
            }
          } else if (msg.type === 'MARAUDER_VANISHED') {
            setPeersMap((prev) => {
              const copy = { ...prev };
              delete copy[msg.clientId];
              return copy;
            });
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (closedIntentionally) return;
        setWsStatus('reconnecting');
        reconnectTimer = setTimeout(connect, 2500);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      closedIntentionally = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [isMapOpen, circleCreds.circleCode, clientId, getWaxKey, sendSealedPosition]);

  // Broadcast updated position whenever selfPos or profile changes while actively sharing
  useEffect(() => {
    if (!isMapOpen || !isSharingLocation || !selfPos) return;
    sendSealedPosition(selfPos, profile);
  }, [selfPos, profile, isMapOpen, isSharingLocation, sendSealedPosition]);

  // Real-time Browser Geolocation with automatic fallback for desktop/Wi-Fi location
  useEffect(() => {
    if (!isMapOpen) return undefined;

    if (!isSharingLocation) {
      setSelfPos(null);
      setGpsError('');
      setGpsStatus('Location sharing paused');
      hasCenteredSelfRef.current = false;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'MISCHIEF_MANAGED',
            circleCode: circleCreds.circleCode,
            clientId,
          })
        );
      }
      return undefined;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      const msg = 'Live GPS requires HTTPS or http://localhost';
      setGpsError(msg);
      setGpsStatus(msg);
      return undefined;
    }

    if (!navigator.geolocation) {
      const msg = 'Browser Geolocation API is unavailable';
      setGpsError(msg);
      setGpsStatus(msg);
      return undefined;
    }

    let cancelled = false;
    let watchId = null;
    let fallbackTriggered = false;

    const handleSuccess = (position, modeLabel) => {
      if (cancelled) return;
      const nextPos = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
        heading: position.coords.heading,
        updatedAt: Date.now(),
      };
      setSelfPos(nextPos);
      setGpsError('');
      const acc = Number.isFinite(position.coords.accuracy)
        ? `±${Math.round(position.coords.accuracy)}m`
        : '';
      setGpsStatus(
        `${modeLabel} (${acc}) • ${formatClockTime(nextPos.updatedAt)}`
      );

      if (!hasCenteredSelfRef.current) {
        hasCenteredSelfRef.current = true;
        setFocusTarget({ lat: nextPos.lat, lng: nextPos.lng, ts: Date.now() });
      }
    };

    const handleGpsError = (err, highAccuracy) => {
      if (cancelled) return;
      if (highAccuracy && (err.code === 2 || err.code === 3)) {
        if (!fallbackTriggered) {
          fallbackTriggered = true;
          startWatcher(false);
        }
        return;
      }
      if (err.code === 1) {
        setGpsError('Location permission denied in browser');
        setGpsStatus('Permission denied — allow location & click Retry GPS');
      } else {
        setGpsError(err.message || 'Location unavailable');
        setGpsStatus(`Waiting for signal (${err.message || 'retrying'})`);
      }
    };

    const startWatcher = (highAccuracy) => {
      if (cancelled) return;
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }

      const options = highAccuracy
        ? { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
        : { enableHighAccuracy: false, maximumAge: 15000, timeout: 20000 };

      setGpsError('');
      setGpsStatus(
        highAccuracy
          ? 'Acquiring live GPS fix...'
          : 'Acquiring network/Wi-Fi location...'
      );

      navigator.geolocation.getCurrentPosition(
        (pos) => handleSuccess(pos, highAccuracy ? 'Live GPS' : 'Live Location'),
        (err) => handleGpsError(err, highAccuracy),
        options
      );

      watchId = navigator.geolocation.watchPosition(
        (pos) => handleSuccess(pos, highAccuracy ? 'Live GPS' : 'Live Location'),
        (err) => handleGpsError(err, highAccuracy),
        options
      );
    };

    startWatcher(true);

    return () => {
      cancelled = true;
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [isMapOpen, isSharingLocation, gpsAttemptNonce, circleCreds.circleCode, clientId]);

  const handleUnlock = () => {
    startBackgroundMusic(soundEnabled);
    playSpellRevealSound(soundEnabled);
    setWasMischiefManaged(false);
    hasCenteredSelfRef.current = false;
    hasCenteredPeerRef.current = false;
    setIsSharingLocation(true);
    setIsMapOpen(true);
    if (!profile.sorted) {
      setShowSorting(true);
    }
  };

  const handleMischiefManaged = () => {
    stopBackgroundMusic();
    playMischiefManagedSound(soundEnabled);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'MISCHIEF_MANAGED',
          circleCode: circleCreds.circleCode,
          clientId,
        })
      );
    }

    setIsClosing(true);
    setTimeout(() => {
      setIsMapOpen(false);
      setIsClosing(false);
      setSelfPos(null);
      setPeersMap({});
      setWasMischiefManaged(true);
    }, 850);
  };

  const visiblePeers = useMemo(() => Object.values(peersMap), [peersMap]);

  const selfMarauder = useMemo(() => {
    if (!isSharingLocation || !selfPos) return null;
    return {
      id: clientId,
      ...profile,
      lat: selfPos.lat,
      lng: selfPos.lng,
      heading: selfPos.heading,
    };
  }, [isSharingLocation, selfPos, clientId, profile]);

  const selfHouse = getHouseById(profile.house);
  const activeMarauderCount = (selfMarauder ? 1 : 0) + visiblePeers.length;

  if (!isMapOpen) {
    return (
      <LockScreen
        onUnlock={handleUnlock}
        wasMischiefManaged={wasMischiefManaged}
        sortedProfile={profile}
      />
    );
  }

  return (
    <div className={`map-app-shell ${isClosing ? 'is-folding-shut' : 'is-revealed'}`}>
      {/* Top Enchanted Parchment Toolbar */}
      <header className="map-topbar">
        <div className="topbar-brand">
          <button
            type="button"
            className="profile-badge-btn"
            onClick={() => setShowSorting(true)}
            style={{ '--house-accent': selfHouse.accent }}
            title="Re-open The Sorting Ceremony"
          >
            <SpiritAnimalIcon id={profile.spiritAnimal} color={profile.inkColor} size={22} />
            <div className="profile-badge-text">
              <strong>{profile.name}</strong>
              <small>{selfHouse.name}</small>
            </div>
          </button>
        </div>

        <div className="topbar-controls">
          <button
            type="button"
            className={`parchment-chip ${isSharingLocation ? 'active' : ''}`}
            onClick={() => setIsSharingLocation((v) => !v)}
            title="Toggle real-time GPS location sharing"
          >
            {isSharingLocation ? <LocateFixed size={15} /> : <LocateOff size={15} />}
            <span>{isSharingLocation ? 'Sharing Live GPS' : 'Share Location'}</span>
          </button>

          {isSharingLocation && (gpsError || !selfPos) && (
            <button
              type="button"
              className="parchment-chip"
              onClick={() => setGpsAttemptNonce((n) => n + 1)}
              title="Retry acquiring real-time GPS location"
            >
              <RefreshCw size={15} />
              <span>Retry GPS</span>
            </button>
          )}

          {selfPos && (
            <button
              type="button"
              className="parchment-chip"
              onClick={() => setFocusTarget({ lat: selfPos.lat, lng: selfPos.lng, ts: Date.now() })}
              title="Center map on your real-time GPS position"
            >
              <Compass size={15} />
              <span>Center</span>
            </button>
          )}

          <button
            type="button"
            className="parchment-chip"
            onClick={() => setShowCircleModal(true)}
            title="Manage Trusted Circle & AES-GCM Wax Seal"
          >
            <ShieldCheck size={15} />
            <span>{circleCreds.circleCode}</span>
            <span className="chip-count">{memberCount}</span>
          </button>

          <button
            type="button"
            className="parchment-chip icon-only"
            onClick={() => setSoundEnabled((s) => !s)}
            title={soundEnabled ? 'Mute magical chimes' : 'Enable magical chimes'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>

          <button
            type="button"
            className="mischief-managed-btn"
            onClick={handleMischiefManaged}
            title="Instantly stop tracking, wipe server coordinates, and fold the map"
          >
            <EyeOff size={16} />
            <span>Mischief Managed</span>
          </button>
        </div>
      </header>

      {/* Main Map Area */}
      <main className="map-workspace">
        <ParchmentMap
          center={selfPos}
          selfMarauder={selfMarauder}
          marauders={visiblePeers}
          focusTarget={focusTarget}
        />

        {/* Floating Status Strip */}
        <div className="status-scroll-bar">
          <span className="status-item">
            <Navigation size={13} />
            {gpsStatus}
          </span>
          <span className="status-divider">•</span>
          <span className="status-item">
            <ShieldCheck size={13} />
            Wax Seal AES-GCM ({wsStatus === 'connected' ? 'Relay Linked' : wsStatus})
          </span>
        </div>

        {/* Notice when no one is sharing location yet */}
        {activeMarauderCount === 0 && (
          <div className="awaiting-location-banner">
            <LocateFixed size={18} />
            <div>
              <strong>
                {gpsError ? gpsError : 'Waiting for a Marauder to share location'}
              </strong>
              <small>
                {gpsError
                  ? 'Allow location access in your browser settings, then click Retry GPS.'
                  : 'Footprints appear only when you or a Trusted Circle member actively share live GPS.'}
              </small>
            </div>
          </div>
        )}

        {/* Toggleable Marauder Roster Drawer */}
        <aside className={`marauder-roster ${showRoster ? 'open' : 'collapsed'}`}>
          <button
            type="button"
            className="roster-toggle"
            onClick={() => setShowRoster((r) => !r)}
          >
            <Users size={15} />
            <span>Marauders ({activeMarauderCount})</span>
          </button>

          {showRoster && (
            <div className="roster-list">
              {selfMarauder ? (
                <button
                  type="button"
                  className="roster-item self"
                  onClick={() =>
                    setFocusTarget({ lat: selfMarauder.lat, lng: selfMarauder.lng, ts: Date.now() })
                  }
                >
                  <SpiritAnimalIcon
                    id={profile.spiritAnimal}
                    color={profile.inkColor}
                    size={18}
                  />
                  <div className="roster-item-info">
                    <strong>{profile.name} (You)</strong>
                    <small>Live GPS shared</small>
                  </div>
                  <Compass size={14} />
                </button>
              ) : (
                <div className="roster-empty-row">
                  {isSharingLocation
                    ? 'Acquiring your GPS fix...'
                    : 'Not sharing your location'}
                </div>
              )}

              {visiblePeers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="roster-item"
                  onClick={() => setFocusTarget({ lat: m.lat, lng: m.lng, ts: Date.now() })}
                >
                  <SpiritAnimalIcon id={m.spiritAnimal} color={m.inkColor} size={18} />
                  <div className="roster-item-info">
                    <strong>{m.name}</strong>
                    <small>{circleCreds.isPrivate ? 'Trusted Circle' : 'Live App User'} • GPS</small>
                  </div>
                  <Sparkles size={13} />
                </button>
              ))}
            </div>
          )}
        </aside>
      </main>

      {/* Modals */}
      {showSorting && (
        <SortingCeremony
          initialProfile={profile}
          canClose={profile.sorted}
          onClose={() => setShowSorting(false)}
          onComplete={(newProfile) => {
            setProfile(newProfile);
            setShowSorting(false);
          }}
        />
      )}

      {showCircleModal && (
        <TrustedCircleModal
          circleCode={circleCreds.circleCode}
          waxSealSecret={circleCreds.waxSealSecret}
          memberCount={memberCount}
          connectionStatus={wsStatus}
          lastEncryptedPacket={lastEncryptedPacket}
          onClose={() => setShowCircleModal(false)}
          onJoinCircle={(nextCode, nextSecret) => {
            setPeersMap({});
            hasCenteredPeerRef.current = false;
            setCircleCreds({
              circleCode: nextCode,
              waxSealSecret: nextSecret,
              isPrivate: nextCode !== PUBLIC_REALM_CREDS.circleCode,
            });
          }}
        />
      )}
    </div>
  );
}
