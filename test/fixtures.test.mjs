import assert from 'node:assert/strict';
import test from 'node:test';
import { readRecords, startPeer } from '../local/peer.mjs';

import { verify } from 'node:crypto';

test('状态原文可验签且存在证书序列号交叠', async () => {
  const data = await readRecords();
  const certs = new Map(data.certificates.map(item => [item.cert, item]));
  const status = new Map(data.responses.map(item => [item.response, item]));
  assert.equal(certs.get('edge-a').serial, certs.get('edge-b').serial);
  assert.notEqual(certs.get('edge-a').issuerKey, certs.get('edge-b').issuerKey);
  for (const item of data.responses) {
    const signer = data.statusSigners.find(candidate => candidate.key === item.key);
    assert.equal(verify(null, Buffer.from(item.body), signer.publicKey, Buffer.from(item.signature, 'base64')), true);
  }
  for (const item of [...data.loads, ...data.handshakes]) {
    const body = JSON.parse(status.get(item.response).body);
    assert.equal(body.issuerKey, certs.get(item.cert).issuerKey);
    assert.equal(body.serial, certs.get(item.cert).serial);
  }
  assert.equal(data.handshakes.filter(item => item.session === 's7').length, 2);
  assert.ok(data.responses.some(item => JSON.parse(item.body).status === 'revoked'));
});

test('观察端从回环地址收到原样合成消息', async t => {
  const observations = await readRecords();
  const entries = Object.values(observations).find(value => Array.isArray(value) && value.length);
  const payload = Buffer.from(JSON.stringify(entries[0]));
  const receiver = await startPeer();
  t.after(() => receiver.close());
  const response = await fetch(receiver.base + '/observe', { method: 'POST', body: payload });
  assert.equal(response.status, 202);
  const received = await (await fetch(receiver.base + '/observations')).json();
  assert.equal(received.length, 1);
  assert.deepEqual(Buffer.from(received[0].body, 'base64'), payload);
});
