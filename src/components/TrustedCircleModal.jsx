import React, { useState } from 'react';
import { Copy, Check, Globe, KeyRound, Shield, Users, RefreshCw, X } from 'lucide-react';
import { PUBLIC_REALM_CREDS, generateCircleCredentials } from '../lib/waxSealCrypto.js';

export default function TrustedCircleModal({
  circleCode,
  waxSealSecret,
  memberCount,
  connectionStatus,
  lastEncryptedPacket,
  onJoinCircle,
  onClose,
}) {
  const [draftCode, setDraftCode] = useState(circleCode);
  const [draftSecret, setDraftSecret] = useState(waxSealSecret);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/#circle=${encodeURIComponent(
          draftCode.trim().toUpperCase()
        )}&seal=${encodeURIComponent(draftSecret.trim())}`
      : '';

  const handleCreateFresh = () => {
    const fresh = generateCircleCredentials();
    setDraftCode(fresh.circleCode);
    setDraftSecret(fresh.waxSealSecret);
  };

  const handleSelectPublicRealm = () => {
    setDraftCode(PUBLIC_REALM_CREDS.circleCode);
    setDraftSecret(PUBLIC_REALM_CREDS.waxSealSecret);
  };

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleApply = (e) => {
    e.preventDefault();
    if (!draftCode.trim() || !draftSecret.trim()) return;
    onJoinCircle(draftCode.trim().toUpperCase(), draftSecret.trim());
    onClose();
  };

  return (
    <div className="modal-backdrop">
      <div className="parchment-modal circle-modal">
        <div className="modal-header">
          <div>
            <p className="modal-kicker">Wax Seal Security</p>
            <h2 className="modal-title">Trusted Circle &amp; Encryption</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="circle-status-strip">
          <span>
            <Users size={15} /> Circle: <strong>{circleCode}</strong> ({memberCount} connected)
          </span>
          <span className={`ws-pill ${connectionStatus}`}>
            {connectionStatus === 'connected' ? 'Relay Linked' : connectionStatus}
          </span>
        </div>

        <form onSubmit={handleApply} className="circle-form">
          <div className="form-section">
            <label htmlFor="circle-code-input" className="section-label">
              Trusted Circle Code
            </label>
            <div className="oath-input-row">
              <input
                id="circle-code-input"
                type="text"
                className="parchment-input"
                value={draftCode}
                onChange={(e) => setDraftCode(e.target.value.toUpperCase())}
                maxLength={24}
                placeholder="e.g. HOGS-742"
                required
              />
              <button
                type="button"
                className="parchment-btn secondary"
                onClick={handleSelectPublicRealm}
                title="See all active Marauders sharing GPS on the web app"
              >
                <Globe size={15} />
                <span>Public Map</span>
              </button>
              <button
                type="button"
                className="parchment-btn secondary"
                onClick={handleCreateFresh}
                title="Generate new private circle and Wax Seal key"
              >
                <RefreshCw size={15} />
                <span>New Private</span>
              </button>
            </div>
          </div>

          <div className="form-section">
            <label htmlFor="wax-seal-input" className="section-label">
              <KeyRound size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Wax Seal Passphrase (AES-GCM 256-bit)
            </label>
            <input
              id="wax-seal-input"
              type="text"
              className="parchment-input mono-input"
              value={draftSecret}
              onChange={(e) => setDraftSecret(e.target.value)}
              placeholder="Secret shared only with your Trusted Marauders"
              required
            />
            <p className="field-help">
              Your coordinates and alias are encrypted in your browser before touching the server.
              Share the invite link below — the secret lives in the <code>#hash</code> fragment and
              is never sent to the server.
            </p>
          </div>

          <div className="invite-box">
            <span className="section-label">Secret Invite Scroll</span>
            <div className="invite-row">
              <input type="text" readOnly value={inviteUrl} className="parchment-input mono-input small" />
              <button type="button" className="parchment-btn secondary" onClick={handleCopyInvite}>
                {copiedInvite ? <Check size={15} /> : <Copy size={15} />}
                <span>{copiedInvite ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          <div className="wax-inspector">
            <div className="inspector-title">
              <Shield size={15} />
              <span>Zero-Knowledge Relay Inspector (What the Server Sees)</span>
            </div>
            {lastEncryptedPacket ? (
              <pre className="inspector-code">
                {JSON.stringify(
                  {
                    circleCode,
                    iv: lastEncryptedPacket.iv,
                    ciphertext: `${lastEncryptedPacket.ciphertext.slice(0, 64)}... (${lastEncryptedPacket.ciphertext.length} chars)`,
                  },
                  null,
                  2
                )}
              </pre>
            ) : (
              <p className="field-help">
                Move on the map or enable tracking to inspect live AES-GCM ciphertext packets.
              </p>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="parchment-btn secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="parchment-btn primary">
              Bind Trusted Circle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
