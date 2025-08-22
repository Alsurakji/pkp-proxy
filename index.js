const express = require('express');
const cors = require('cors');
const pkp = require('pkp-ic');

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (_req, res) => res.json({ ok: true }));

// Search stations
app.get('/stations', async (req, res) => {
  try {
    const q = (req.query.q || '').toLowerCase();
    const all = await pkp.stations();
    const filtered = q
      ? all.filter(s => s.name && s.name.toLowerCase().includes(q))
      : all;
    res.json(filtered.slice(0, 20).map(s => ({ id: s.id, name: s.name })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Search journeys
app.get('/journeys', async (req, res) => {
  try {
    const { from, to, date, direct } = req.query;
    if (!from || !to || !date) return res.status(400).json({ error: 'from,to,date required' });

    const dt = new Date(date);
    const journeys = await pkp.journeys(from, to, dt, {
      results: 6,
      direct: String(direct).toLowerCase() === 'true',
      language: 'en'
    });

    const out = journeys.map(j => {
      const leg = j.legs?.[0];
      const line = leg?.line;
      return {
        trainNumber: line?.name || line?.id || 'n/a',
        operator: line?.info?.P1 || 'PKP Intercity',
        departureTime: leg?.departure,
        arrivalTime: leg?.arrival,
        from: leg?.origin?.name,
        to: leg?.destination?.name
      };
    });

    res.json(out);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Start server
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`PKP proxy running on port ${port}`));
