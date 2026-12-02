import crypto from 'node:crypto';

/**
 * Zero-knowledge WebSocket relay for Trusted Circles.
 * Stores only opaque AES-GCM encrypted packets in memory and wipes them
 * immediately upon "Mischief Managed" or socket disconnect.
 */
export class CircleRelay {
  constructor() {
    /** @type {Map<string, Map<string, { ws: any, encryptedPacket: { iv: string, ciphertext: string } | null, updatedAt: number }>>} */
    this.circles = new Map();
    /** @type {WeakMap<any, { circleCode: string, clientId: string }>} */
    this.socketMeta = new WeakMap();
  }

  /**
   * Normalize and validate a circle code.
   * @param {string} raw
   * @returns {string | null}
   */
  static normalizeCode(raw) {
    if (typeof raw !== 'string') return null;
    const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (cleaned.length < 3 || cleaned.length > 24) return null;
    return cleaned;
  }

  /**
   * Safe JSON send helper.
   * @param {any} ws
   * @param {object} payload
   */
  static send(ws, payload) {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
    }
  }

  /**
   * Handle an incoming parsed JSON message from a WebSocket client.
   * @param {any} ws
   * @param {object} msg
   */
  handleMessage(ws, msg) {
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'PING':
        CircleRelay.send(ws, { type: 'PONG', ts: Date.now() });
        break;

      case 'JOIN_CIRCLE':
        this.joinCircle(ws, msg.circleCode, msg.clientId);
        break;

      case 'WAX_SEAL_UPDATE':
        this.relaySealedUpdate(ws, msg);
        break;

      case 'MISCHIEF_MANAGED':
        this.wipeClient(ws, 'mischief_managed');
        break;

      default:
        CircleRelay.send(ws, { type: 'ERROR', message: 'Unknown incantation.' });
    }
  }

  /**
   * Join a Trusted Circle and receive the current encrypted snapshot.
   * @param {any} ws
   * @param {string} rawCode
   * @param {string} rawClientId
   */
  joinCircle(ws, rawCode, rawClientId) {
    const circleCode = CircleRelay.normalizeCode(rawCode);
    if (!circleCode) {
      CircleRelay.send(ws, { type: 'ERROR', message: 'Invalid Trusted Circle code.' });
      return;
    }

    const clientId =
      typeof rawClientId === 'string' && rawClientId.trim().length >= 4
        ? rawClientId.trim().slice(0, 64)
        : crypto.randomUUID();

    // Cleanly depart any previous circle first
    this.removeSocket(ws, 'switched_circle');

    if (!this.circles.has(circleCode)) {
      this.circles.set(circleCode, new Map());
    }

    const room = this.circles.get(circleCode);
    room.set(clientId, {
      ws,
      encryptedPacket: null,
      updatedAt: Date.now(),
    });
    this.socketMeta.set(ws, { circleCode, clientId });

    // Collect only encrypted packets from other active marauders
    const peers = [];
    for (const [peerId, entry] of room.entries()) {
      if (peerId !== clientId && entry.encryptedPacket) {
        peers.push({
          clientId: peerId,
          iv: entry.encryptedPacket.iv,
          ciphertext: entry.encryptedPacket.ciphertext,
          updatedAt: entry.updatedAt,
        });
      }
    }

    CircleRelay.send(ws, {
      type: 'CIRCLE_JOINED',
      circleCode,
      clientId,
      memberCount: room.size,
      peers,
    });

    this.broadcastToRoom(circleCode, clientId, {
      type: 'CIRCLE_PRESENCE',
      circleCode,
      memberCount: room.size,
    });
  }

  /**
   * Relay an AES-GCM encrypted location update without inspecting plaintext.
   * @param {any} ws
   * @param {object} msg
   */
  relaySealedUpdate(ws, msg) {
    const meta = this.socketMeta.get(ws);
    if (!meta) {
      CircleRelay.send(ws, { type: 'ERROR', message: 'Join a Trusted Circle first.' });
      return;
    }

    const { iv, ciphertext } = msg;
    if (
      typeof iv !== 'string' ||
      typeof ciphertext !== 'string' ||
      iv.length < 8 ||
      iv.length > 128 ||
      ciphertext.length < 16 ||
      ciphertext.length > 8192
    ) {
      CircleRelay.send(ws, { type: 'ERROR', message: 'Malformed Wax Seal packet.' });
      return;
    }

    const room = this.circles.get(meta.circleCode);
    if (!room) return;

    const entry = room.get(meta.clientId);
    if (!entry) return;

    const now = Date.now();
    entry.encryptedPacket = { iv, ciphertext };
    entry.updatedAt = now;

    this.broadcastToRoom(meta.circleCode, meta.clientId, {
      type: 'PEER_SEALED_UPDATE',
      clientId: meta.clientId,
      iv,
      ciphertext,
      updatedAt: now,
    });
  }

  /**
   * Wipe a client's coordinates from memory while keeping or closing their room entry.
   * @param {any} ws
   * @param {string} reason
   */
  wipeClient(ws, reason = 'mischief_managed') {
    const meta = this.socketMeta.get(ws);
    if (!meta) return;

    const room = this.circles.get(meta.circleCode);
    if (!room) return;

    const entry = room.get(meta.clientId);
    if (entry) {
      entry.encryptedPacket = null;
      entry.updatedAt = Date.now();
    }

    this.broadcastToRoom(meta.circleCode, meta.clientId, {
      type: 'MARAUDER_VANISHED',
      clientId: meta.clientId,
      reason,
    });

    CircleRelay.send(ws, {
      type: 'WIPE_CONFIRMED',
      circleCode: meta.circleCode,
      wipedAt: Date.now(),
    });
  }

  /**
   * Remove socket completely on disconnect or circle switch.
   * @param {any} ws
   * @param {string} reason
   */
  removeSocket(ws, reason = 'disconnected') {
    const meta = this.socketMeta.get(ws);
    if (!meta) return;

    const room = this.circles.get(meta.circleCode);
    if (room) {
      const existing = room.get(meta.clientId);
      const hadPacket = Boolean(existing?.encryptedPacket);
      room.delete(meta.clientId);

      if (hadPacket) {
        this.broadcastToRoom(meta.circleCode, meta.clientId, {
          type: 'MARAUDER_VANISHED',
          clientId: meta.clientId,
          reason,
        });
      }

      this.broadcastToRoom(meta.circleCode, meta.clientId, {
        type: 'CIRCLE_PRESENCE',
        circleCode: meta.circleCode,
        memberCount: room.size,
      });

      if (room.size === 0) {
        this.circles.delete(meta.circleCode);
      }
    }

    this.socketMeta.delete(ws);
  }

  /**
   * Broadcast a JSON payload to everyone in a room except senderClientId.
   * @param {string} circleCode
   * @param {string} senderClientId
   * @param {object} payload
   */
  broadcastToRoom(circleCode, senderClientId, payload) {
    const room = this.circles.get(circleCode);
    if (!room) return;
    for (const [peerId, entry] of room.entries()) {
      if (peerId !== senderClientId) {
        CircleRelay.send(entry.ws, payload);
      }
    }
  }

  /**
   * Return aggregate, non-identifying stats for a circle.
   * @param {string} rawCode
   */
  getCircleInfo(rawCode) {
    const circleCode = CircleRelay.normalizeCode(rawCode);
    if (!circleCode) return null;
    const room = this.circles.get(circleCode);
    return {
      circleCode,
      activeMembers: room ? room.size : 0,
      zeroKnowledge: true,
    };
  }
}
