const test = require('node:test');
const assert = require('node:assert/strict');
const {calculateBMI} = require('./caliculator');
test('calculates metric BMI', () => assert.equal(calculateBMI(80, 2), 20));
test('rejects invalid measurements', () => {
  for (const args of [[0, 1.8], [80, 0], [NaN, 1.8], [80, Infinity], [-2, 1.8], [80, 4], ['80', 1.8]]) assert.throws(() => calculateBMI(...args), RangeError);
});
