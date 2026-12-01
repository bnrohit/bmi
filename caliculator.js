'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const page = fs.readFileSync(path.join(__dirname, 'bmiCalculator.html'));
const maxBody = 2048;

function calculateBMI(weightKg, heightM) {
  if (typeof weightKg !== 'number' || typeof heightM !== 'number' ||
      !Number.isFinite(weightKg) || !Number.isFinite(heightM) ||
      weightKg <= 0 || heightM <= 0 || weightKg > 1000 || heightM > 3) {
    throw new RangeError('Enter a positive weight in kg and height in meters (up to 1000 kg and 3 m).');
  }
  return weightKg / (heightM * heightM);
}

function reply(res, status, content, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, {'Content-Type': type, 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"});
  res.end(content);
}

async function app(req, res) {
  const route = (req.url || '').split('?')[0];
  if (req.method === 'GET' && ['/', '/bmiCalculator'].includes(route)) {
    return reply(res, 200, page, 'text/html; charset=utf-8');
  }
  if (req.method !== 'POST' || route !== '/bmiCalculator') return reply(res, 404, 'Not found.');
  if ((req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() !== 'application/x-www-form-urlencoded') {
    return reply(res, 415, 'Use URL-encoded form data.');
  }
  if (Number(req.headers['content-length'] || 0) > maxBody) {
    res.setHeader('Connection', 'close');
    req.resume();
    return reply(res, 413, 'Request too large.');
  }
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > maxBody) {
        res.setHeader('Connection', 'close');
        reply(res, 413, 'Request too large.');
        return;
      }
      chunks.push(chunk);
    }
    const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
    if (form.getAll('Weight').length !== 1 || form.getAll('Height').length !== 1 ||
        !form.get('Weight').trim() || !form.get('Height').trim()) {
      return reply(res, 400, 'Weight and height are required.');
    }
    const bmi = calculateBMI(Number(form.get('Weight')), Number(form.get('Height')));
    return reply(res, 200, 'BMI: ' + bmi.toFixed(1) + ' kg/m². Adult screening estimate, not a diagnosis.');
  } catch (err) {
    if (!res.headersSent && !res.destroyed) reply(res, 400, 'Invalid or interrupted request.');
  }
}

function createServer() {
  return http.createServer({requestTimeout: 15000, headersTimeout: 10000, keepAliveTimeout: 2000, maxHeaderSize: 8192}, app);
}
if (require.main === module) {
  createServer().listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () => console.log('BMI calculator ready'));
}
module.exports = {app, calculateBMI, createServer};
