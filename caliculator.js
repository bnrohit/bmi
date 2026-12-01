'use strict';
const express = require('express');
const path = require('path');
const app = express();

function calculateBMI(weightKg, heightM) {
  if (typeof weightKg !== 'number' || typeof heightM !== 'number' ||
      !Number.isFinite(weightKg) || !Number.isFinite(heightM) ||
      weightKg <= 0 || heightM <= 0 || weightKg > 1000 || heightM > 3) {
    throw new RangeError('Enter a positive weight in kg and height in meters (up to 1000 kg and 3 m).');
  }
  return weightKg / (heightM * heightM);
}

app.disable('x-powered-by');
app.use(express.urlencoded({extended: false, limit: '2kb', parameterLimit: 4}));
app.get(['/', '/bmiCalculator'], (req, res) => {
  res.sendFile(path.join(__dirname, 'bmiCalculator.html'));
});
app.post('/bmiCalculator', (req, res) => {
  try {
    const {Weight, Height} = req.body || {};
    if (typeof Weight !== 'string' || typeof Height !== 'string' || !Weight.trim() || !Height.trim()) throw new RangeError('Weight and height are required.');
    const bmi = calculateBMI(Number(Weight), Number(Height));
    res.type('text/plain').send('BMI: ' + bmi.toFixed(1) + ' kg/m². Adult screening estimate, not a diagnosis.');
  } catch (err) {
    res.status(400).type('text/plain').send(err.message);
  }
});
if (require.main === module) {
  app.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () => console.log('BMI calculator ready'));
}
module.exports = {app, calculateBMI};
