const test = require('node:test');
const assert = require('node:assert');
const S = require('./sheet.js');

test('sorts by time without changing the original', () => {
  const list = [{ time: '14:00' }, { time: '07:30' }];
  assert.deepStrictEqual(S.byTime(list).map((x) => x.time), ['07:30', '14:00']);
  assert.strictEqual(list[0].time, '14:00');
});

test('reads common time formats and rejects bad ones', () => {
  assert.strictEqual(S.toTime('7:30am'), '07:30');
  assert.strictEqual(S.toTime('12am'), '00:00');
  assert.strictEqual(S.toTime('12 PM'), '12:00');
  assert.strictEqual(S.toTime('25:00'), '');
  assert.strictEqual(S.toTime('7'), '');
});

test('parses a pasted list and reports bad lines', () => {
  const { scenes, skipped } = S.parseScenes('1, Jetty, dawn, 6:15\nnonsense');
  assert.deepStrictEqual(scenes, [{ number: '1', description: 'Jetty, dawn', time: '06:15' }]);
  assert.deepStrictEqual(skipped, ['nonsense']);
});

test('a sheet survives the share link, including Malayalam and symbols', () => {
  const sheet = { ...S.emptySheet(), location: 'ആലപ്പുഴ #1 & 100%' };
  assert.deepStrictEqual(S.decodeSheet(S.encodeSheet(sheet)), sheet);
});

test('a broken link returns null', () => {
  assert.strictEqual(S.decodeSheet('%7Bbroken'), null);
});
