const test = require('node:test');
const assert = require('node:assert/strict');
const {calculateBMI} = require('./caliculator');
test('calculates metric BMI', () => assert.equal(calculateBMI(80, 2), 20));
test('rejects invalid measurements', () => {
  for (const args of [[0, 1.8], [80, 0], [NaN, 1.8], [80, Infinity], [-2, 1.8], [80, 4], ['80', 1.8]]) assert.throws(() => calculateBMI(...args), RangeError);
});

test('local server handles normal and invalid POST requests', async () => {
  const {createServer} = require('./caliculator');
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/bmiCalculator';
    const page = await fetch(url);
    assert.equal(page.status, 200);
    const form = await fetch(url, {method:'POST', body:new URLSearchParams({Weight:'80', Height:'2'})});
    assert.equal(form.status, 200);
    assert.match(await form.text(), /20\.0/);
    const bad = await fetch(url, {method:'POST', body:new URLSearchParams({Weight:'80', Height:'0'})});
    assert.equal(bad.status, 400);
    const oversized = await fetch(url, {method:'POST', body:new URLSearchParams({Weight:'1'.repeat(3000), Height:'2'})});
    assert.equal(oversized.status, 413);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
