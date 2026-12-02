import test from 'node:test';
import assert from 'node:assert/strict';
import { CircleRelay } from '../server/circleRelay.js';

function createMockSocket() {
  const sent = [];
  return {
    readyState: 1,
    sent,
    send(raw) {
      sent.push(JSON.parse(raw));
    },
  };
}

test('CircleRelay relays encrypted updates without plaintext and wipes on Mischief Managed', () => {
  const relay = new CircleRelay();
  const alice = createMockSocket();
  const bob = createMockSocket();

  relay.handleMessage(alice, {
    type: 'JOIN_CIRCLE',
    circleCode: 'hogs-742',
    clientId: 'alice-1',
  });
  assert.equal(alice.sent[0].type, 'CIRCLE_JOINED');
  assert.equal(alice.sent[0].circleCode, 'HOGS-742');
  assert.equal(alice.sent[0].memberCount, 1);

  relay.handleMessage(bob, {
    type: 'JOIN_CIRCLE',
    circleCode: 'HOGS-742',
    clientId: 'bob-2',
  });
  assert.equal(bob.sent[0].type, 'CIRCLE_JOINED');
  assert.equal(bob.sent[0].memberCount, 2);

  // Alice sends a Wax Seal encrypted packet
  relay.handleMessage(alice, {
    type: 'WAX_SEAL_UPDATE',
    circleCode: 'HOGS-742',
    clientId: 'alice-1',
    iv: 'AAAAAAAAAAAAAAAA',
    ciphertext: 'BBBBBBBBBBBBBBBBBBBBBBBB',
  });

  const bobUpdates = bob.sent.filter((m) => m.type === 'PEER_SEALED_UPDATE');
  assert.equal(bobUpdates.length, 1);
  assert.equal(bobUpdates[0].clientId, 'alice-1');
  assert.equal(bobUpdates[0].ciphertext, 'BBBBBBBBBBBBBBBBBBBBBBBB');

  // Alice casts Mischief Managed -> server wipes packet & notifies Bob
  relay.handleMessage(alice, {
    type: 'MISCHIEF_MANAGED',
    circleCode: 'HOGS-742',
    clientId: 'alice-1',
  });

  const wipeConfirms = alice.sent.filter((m) => m.type === 'WIPE_CONFIRMED');
  assert.equal(wipeConfirms.length, 1);

  const bobVanish = bob.sent.filter((m) => m.type === 'MARAUDER_VANISHED');
  assert.equal(bobVanish.length, 1);
  assert.equal(bobVanish[0].clientId, 'alice-1');
  assert.equal(bobVanish[0].reason, 'mischief_managed');

  // New joiner Charlie should NOT receive Alice's wiped packet
  const charlie = createMockSocket();
  relay.handleMessage(charlie, {
    type: 'JOIN_CIRCLE',
    circleCode: 'HOGS-742',
    clientId: 'charlie-3',
  });
  assert.equal(charlie.sent[0].peers.length, 0);
});
