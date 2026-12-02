import React, { useState } from 'react';
import { Sparkles, ShieldCheck, Feather } from 'lucide-react';
import { WaxSealEmblem } from './ParchmentIcons.jsx';

const OATH_PHRASE = 'i solemnly swear that i am up to no good';

export default function LockScreen({ onUnlock, wasMischiefManaged, sortedProfile }) {
  const [incantation, setIncantation] = useState('');
  const [unfolding, setUnfolding] = useState(false);
  const [errorHint, setErrorHint] = useState('');

  const triggerReveal = () => {
    if (unfolding) return;
    setErrorHint('');
    setUnfolding(true);
    setTimeout(() => {
      onUnlock();
    }, 950);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const normalized = incantation.trim().toLowerCase().replace(/[^a-z\s]/g, '');
    if (
      normalized === OATH_PHRASE ||
      normalized.includes('solemnly swear') ||
      normalized.includes('up to no good')
    ) {
      triggerReveal();
    } else {
      setErrorHint(
        'The parchment remains blank. Speak the true oath — or tap the Wax Seal below to cast it.'
      );
    }
  };

  return (
    <div className={`lock-screen-backdrop ${unfolding ? 'is-unfolding' : ''}`}>
      <div className="parchment-fold-left" />
      <div className="parchment-fold-right" />

      <div className="lock-scroll-card">
        <div className="ornate-corner tl" />
        <div className="ornate-corner tr" />
        <div className="ornate-corner bl" />
        <div className="ornate-corner br" />

        {wasMischiefManaged && (
          <div className="mischief-banner">
            <Feather size={16} />
            <span>Mischief Managed — Coordinates wiped from the relay</span>
          </div>
        )}

        <p className="lock-makers-line">
          Messrs. Moony, Wormtail, Padfoot, and Prongs
          <br />
          Purveyors of Aids to Magical Mischief-Makers
        </p>

        <h1 className="lock-title">The Marauder&apos;s Map</h1>
        <p className="lock-subtitle">
          A private, Wax-Seal encrypted parchment locator for your Trusted Circle
        </p>

        <button
          type="button"
          className="wax-seal-trigger"
          onClick={triggerReveal}
          aria-label="Tap Wax Seal to cast I Solemnly Swear"
        >
          <div className="wax-seal-glow" />
          <WaxSealEmblem size={88} />
          <span className="wax-seal-caption">
            <Sparkles size={15} />
            Tap Wax Seal to Reveal Map
          </span>
        </button>

        <form onSubmit={handleSubmit} className="oath-form">
          <label htmlFor="oath-input" className="oath-label">
            Or whisper the incantation:
          </label>
          <div className="oath-input-row">
            <input
              id="oath-input"
              type="text"
              value={incantation}
              onChange={(e) => {
                setIncantation(e.target.value);
                if (errorHint) setErrorHint('');
              }}
              placeholder="I solemnly swear that I am up to no good..."
              className="parchment-input"
              autoComplete="off"
            />
            <button type="submit" className="parchment-btn primary">
              Reveal
            </button>
          </div>
          {errorHint && <p className="oath-error">{errorHint}</p>}
        </form>

        <div className="lock-footer-notes">
          <span>
            <ShieldCheck size={14} /> AES-GCM Wax Seal End-to-End Encryption
          </span>
          {sortedProfile?.sorted && (
            <span>
              Sorted as <strong>{sortedProfile.name}</strong>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
