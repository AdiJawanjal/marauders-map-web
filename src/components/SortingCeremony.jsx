import React, { useState } from 'react';
import { Dices, Sparkles, X } from 'lucide-react';
import {
  HOUSES,
  SPIRIT_ANIMALS,
  INK_COLORS,
  RANDOM_ALIASES,
  getHouseById,
  getSpiritById,
} from '../lib/lore.js';
import { HouseCrestIcon, SpiritAnimalIcon } from './ParchmentIcons.jsx';

export default function SortingCeremony({ initialProfile, onComplete, onClose, canClose }) {
  const [name, setName] = useState(initialProfile?.name || 'Moony');
  const [house, setHouse] = useState(initialProfile?.house || 'crimson');
  const [spiritAnimal, setSpiritAnimal] = useState(initialProfile?.spiritAnimal || 'stag');
  const [inkColor, setInkColor] = useState(initialProfile?.inkColor || '#7f1d1d');

  const selectedHouse = getHouseById(house);
  const selectedSpirit = getSpiritById(spiritAnimal);

  const rollRandomName = () => {
    const pick = RANDOM_ALIASES[Math.floor(Math.random() * RANDOM_ALIASES.length)];
    setName(pick);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim() || 'Wandering Marauder';
    onComplete({
      name: trimmed.slice(0, 28),
      house,
      spiritAnimal,
      inkColor,
      sorted: true,
    });
  };

  return (
    <div className="modal-backdrop">
      <div className="parchment-modal sorting-modal">
        <div className="modal-header">
          <div>
            <p className="modal-kicker">The Sorting Ceremony</p>
            <h2 className="modal-title">Inscribe Your Marauder Identity</h2>
          </div>
          {canClose && (
            <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
              <X size={20} />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="sorting-form">
          <div className="form-section">
            <label htmlFor="marauder-alias" className="section-label">
              1. Marauder Alias
            </label>
            <div className="oath-input-row">
              <input
                id="marauder-alias"
                type="text"
                className="parchment-input"
                maxLength={28}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name on the parchment..."
                required
              />
              <button
                type="button"
                className="parchment-btn secondary"
                onClick={rollRandomName}
                title="Roll random alias"
              >
                <Dices size={16} />
                <span>Random</span>
              </button>
            </div>
          </div>

          <div className="form-section">
            <span className="section-label">2. Choose Your House</span>
            <div className="house-grid">
              {HOUSES.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHouse(h.id)}
                  className={`choice-card ${house === h.id ? 'selected' : ''}`}
                  style={{ '--choice-accent': h.accent }}
                >
                  <HouseCrestIcon houseId={h.id} size={26} />
                  <div className="choice-text">
                    <strong>{h.name}</strong>
                    <small>{h.motto}</small>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="form-section">
            <span className="section-label">3. Spirit Animal & Footprint Form</span>
            <div className="spirit-grid">
              {SPIRIT_ANIMALS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSpiritAnimal(s.id)}
                  className={`spirit-chip ${spiritAnimal === s.id ? 'selected' : ''}`}
                >
                  <SpiritAnimalIcon id={s.id} color={inkColor} size={22} />
                  <div>
                    <div className="spirit-name">{s.name}</div>
                    <div className="spirit-meta">
                      {s.footprint} prints • {s.trait}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="form-section">
            <span className="section-label">4. Magical Quill Ink</span>
            <div className="ink-swatch-row">
              {INK_COLORS.map((ink) => (
                <button
                  key={ink.id}
                  type="button"
                  onClick={() => setInkColor(ink.hex)}
                  className={`ink-swatch ${inkColor === ink.hex ? 'selected' : ''}`}
                  title={ink.name}
                >
                  <span className="ink-dot" style={{ backgroundColor: ink.hex }} />
                  <span>{ink.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="sorting-preview">
            <span className="preview-label">Live Parchment Banner Preview:</span>
            <div
              className="ribbon-preview"
              style={{ borderColor: selectedHouse.accent, color: inkColor }}
            >
              <SpiritAnimalIcon id={spiritAnimal} color={inkColor} size={20} />
              <span className="ribbon-name">{name.trim() || 'Wandering Marauder'}</span>
              <span className="ribbon-sub">({selectedSpirit.footprint} trail)</span>
            </div>
          </div>

          <div className="modal-actions">
            <button type="submit" className="parchment-btn primary large">
              <Sparkles size={17} />
              <span>Seal Identity onto Parchment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
