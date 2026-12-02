import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getHouseById, getSpiritById } from '../lib/lore.js';
import { CompassRose, getFootprintSvgHtml } from './ParchmentIcons.jsx';

const FOOTPRINT_LIFETIME_MS = 35000;
const MIN_STEP_METERS = 2.5;
const MAX_STEP_JUMP_METERS = 500;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function toDeg(rad) {
  return (rad * 180) / Math.PI;
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeBearing(lat1, lng1, lat2, lng2) {
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function offsetLateral(lat, lng, bearingDeg, side, meters = 1.6) {
  const perpDeg = bearingDeg + (side === 'left' ? -90 : 90);
  const rad = toRad(perpDeg);
  const dLat = (meters * Math.cos(rad)) / 111320;
  const dLng = (meters * Math.sin(rad)) / (111320 * Math.cos(toRad(lat)));
  return [lat + dLat, lng + dLng];
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function buildBannerHtml(marauder, isSelf, distanceLabel) {
  const house = getHouseById(marauder.house);
  const spirit = getSpiritById(marauder.spiritAnimal);
  const safeName = escapeHtml(marauder.name);
  const safeMeta = escapeHtml(
    isSelf ? `${spirit.name} (You)` : `${spirit.name}${distanceLabel ? ` • ${distanceLabel}` : ''}`
  );
  const compactDist = !isSelf && distanceLabel ? `<span class="banner-dist">${escapeHtml(distanceLabel)}</span>` : '';

  return `
    <div class="marauder-banner ${isSelf ? 'is-self' : ''}" title="${safeMeta}" style="--house-accent: ${house.accent}; --ink-color: ${marauder.inkColor || '#2b1d12'};">
      <div class="banner-ribbon-wing left"></div>
      <div class="banner-body">
        <span class="banner-dot" style="background:${marauder.inkColor || '#2b1d12'}"></span>
        <span class="banner-name">${safeName}</span>
        ${compactDist}
      </div>
      <div class="banner-ribbon-wing right"></div>
    </div>
  `;
}

function formatDistance(meters) {
  if (meters == null || Number.isNaN(meters)) return '';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export default function ParchmentMap({
  center,
  selfMarauder,
  marauders,
  focusTarget,
  onMapClickWalk,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const bannerMarkersRef = useRef(new Map());
  const trailStateRef = useRef(new Map());
  const standingPairRef = useRef(new Map());
  const footprintsByMarauderRef = useRef(new Map());
  const footprintLayerRef = useRef(null);
  const bannerLayerRef = useRef(null);
  const [coordsLabel, setCoordsLabel] = useState('');

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return undefined;

    const initialLatLng = center ? [center.lat, center.lng] : [25, 10];
    const initialZoom = center ? 17 : 3;

    const map = L.map(mapContainerRef.current, {
      center: initialLatLng,
      zoom: initialZoom,
      minZoom: 2,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    footprintLayerRef.current = L.layerGroup().addTo(map);
    bannerLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      if (onMapClickWalk) {
        onMapClickWalk(e.latlng.lat, e.latlng.lng);
      }
    });

    map.on('moveend', () => {
      const c = map.getCenter();
      setCoordsLabel(`${c.lat.toFixed(4)}° N, ${c.lng.toFixed(4)}° E`);
    });

    const initialCenter = map.getCenter();
    setCoordsLabel(`${initialCenter.lat.toFixed(4)}° N, ${initialCenter.lng.toFixed(4)}° E`);

    mapRef.current = map;

    return () => {
      for (const entries of footprintsByMarauderRef.current.values()) {
        for (const item of entries) {
          clearTimeout(item.timerId);
        }
      }
      footprintsByMarauderRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Fly to target when requested (e.g. first GPS fix or clicking a Marauder in the roster)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;
    map.flyTo([focusTarget.lat, focusTarget.lng], Math.max(map.getZoom(), 17), {
      duration: 0.9,
    });
  }, [focusTarget]);

  // Synchronize Marauder banners and spectral footprints
  useEffect(() => {
    const map = mapRef.current;
    const bannerLayer = bannerLayerRef.current;
    const footprintLayer = footprintLayerRef.current;
    if (!map || !bannerLayer || !footprintLayer) return;

    const spawnFootprint = (
      marauderId,
      fpLat,
      fpLng,
      footprintType,
      inkColor,
      bearing,
      side,
      persistent = false
    ) => {
      const fpIcon = L.divIcon({
        className: persistent ? 'spectral-footprint-icon persistent' : 'spectral-footprint-icon',
        html: getFootprintSvgHtml(footprintType, inkColor || '#2b1d12', bearing, side),
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      const fpMarker = L.marker([fpLat, fpLng], {
        icon: fpIcon,
        interactive: false,
        zIndexOffset: 100,
      }).addTo(footprintLayer);

      if (persistent) {
        return fpMarker;
      }

      if (!footprintsByMarauderRef.current.has(marauderId)) {
        footprintsByMarauderRef.current.set(marauderId, new Set());
      }
      const record = { marker: fpMarker, timerId: null };
      const bucket = footprintsByMarauderRef.current.get(marauderId);
      record.timerId = setTimeout(() => {
        footprintLayer.removeLayer(fpMarker);
        bucket.delete(record);
      }, FOOTPRINT_LIFETIME_MS);
      bucket.add(record);
      return fpMarker;
    };

    const clearStandingPair = (marauderId) => {
      const pair = standingPairRef.current.get(marauderId);
      if (pair) {
        for (const m of pair) footprintLayer.removeLayer(m);
        standingPairRef.current.delete(marauderId);
      }
    };

    const allList = selfMarauder ? [selfMarauder, ...marauders] : [...marauders];
    const activeIds = new Set(allList.map((m) => m.id));

    // Remove banners and footprints for Marauders who vanished ("Mischief Managed", stopped sharing, or disconnected)
    for (const [id, marker] of bannerMarkersRef.current.entries()) {
      if (!activeIds.has(id)) {
        bannerLayer.removeLayer(marker);
        bannerMarkersRef.current.delete(id);
        trailStateRef.current.delete(id);
        clearStandingPair(id);

        const bucket = footprintsByMarauderRef.current.get(id);
        if (bucket) {
          for (const item of bucket) {
            clearTimeout(item.timerId);
            footprintLayer.removeLayer(item.marker);
          }
          footprintsByMarauderRef.current.delete(id);
        }
      }
    }

    for (const m of allList) {
      if (typeof m.lat !== 'number' || typeof m.lng !== 'number') continue;

      const isSelf = selfMarauder && m.id === selfMarauder.id;
      const distLabel =
        !isSelf && selfMarauder
          ? formatDistance(haversineMeters(selfMarauder.lat, selfMarauder.lng, m.lat, m.lng))
          : '';

      const icon = L.divIcon({
        className: 'marauder-banner-icon',
        html: buildBannerHtml(m, isSelf, distLabel),
        iconSize: [120, 22],
        iconAnchor: [60, 26],
      });

      const existingMarker = bannerMarkersRef.current.get(m.id);
      if (existingMarker) {
        existingMarker.setLatLng([m.lat, m.lng]);
        existingMarker.setIcon(icon);
      } else {
        const marker = L.marker([m.lat, m.lng], {
          icon,
          zIndexOffset: isSelf ? 900 : 500,
        }).addTo(bannerLayer);
        bannerMarkersRef.current.set(m.id, marker);
      }

      const spirit = getSpiritById(m.spiritAnimal);
      const trail = trailStateRef.current.get(m.id);

      if (!trail) {
        // Keep standing footprints beneath each active user sharing location
        const initialBearing =
          typeof m.heading === 'number' && !Number.isNaN(m.heading) ? m.heading : 0;
        const [leftLat, leftLng] = offsetLateral(m.lat, m.lng, initialBearing, 'left', 1.1);
        const [rightLat, rightLng] = offsetLateral(m.lat, m.lng, initialBearing, 'right', 1.1);
        const leftMarker = spawnFootprint(
          m.id,
          leftLat,
          leftLng,
          spirit.footprint,
          m.inkColor,
          initialBearing,
          'left',
          true
        );
        const rightMarker = spawnFootprint(
          m.id,
          rightLat,
          rightLng,
          spirit.footprint,
          m.inkColor,
          initialBearing,
          'right',
          true
        );
        standingPairRef.current.set(m.id, [leftMarker, rightMarker]);

        trailStateRef.current.set(m.id, {
          lat: m.lat,
          lng: m.lng,
          side: 'left',
        });
      } else {
        const moved = haversineMeters(trail.lat, trail.lng, m.lat, m.lng);
        if (moved >= MIN_STEP_METERS) {
          const bearing = computeBearing(trail.lat, trail.lng, m.lat, m.lng);
          const nextSide = trail.side === 'left' ? 'right' : 'left';

          // Move standing pair forward and leave fading trail step behind
          clearStandingPair(m.id);
          if (moved <= MAX_STEP_JUMP_METERS) {
            const [fpLat, fpLng] = offsetLateral(trail.lat, trail.lng, bearing, nextSide);
            spawnFootprint(m.id, fpLat, fpLng, spirit.footprint, m.inkColor, bearing, nextSide, false);
          }

          const [sLeftLat, sLeftLng] = offsetLateral(m.lat, m.lng, bearing, 'left', 1.1);
          const [sRightLat, sRightLng] = offsetLateral(m.lat, m.lng, bearing, 'right', 1.1);
          standingPairRef.current.set(m.id, [
            spawnFootprint(m.id, sLeftLat, sLeftLng, spirit.footprint, m.inkColor, bearing, 'left', true),
            spawnFootprint(m.id, sRightLat, sRightLng, spirit.footprint, m.inkColor, bearing, 'right', true),
          ]);

          trailStateRef.current.set(m.id, {
            lat: m.lat,
            lng: m.lng,
            side: nextSide,
          });
        }
      }
    }
  }, [selfMarauder, marauders]);

  return (
    <div className="parchment-map-stage">
      <div ref={mapContainerRef} className="leaflet-parchment-canvas" />

      {/* Aged parchment texture & vignette overlays (non-interactive) */}
      <div className="parchment-grain-overlay" />
      <div className="parchment-vignette-overlay" />
      <div className="parchment-border-frame">
        <div className="ornate-corner tl" />
        <div className="ornate-corner tr" />
        <div className="ornate-corner bl" />
        <div className="ornate-corner br" />
      </div>

      {/* Compass Rose & Coordinate Legend */}
      <div className="compass-overlay" aria-hidden="true">
        <CompassRose size={84} />
      </div>

      {coordsLabel && <div className="coords-scroll-badge">{coordsLabel}</div>}
    </div>
  );
}
