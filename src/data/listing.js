// Single source of truth for both listing versions. Must match ../../15 Fictional Page Design Brief.md.
// Everything here is fictional.
export const listing = {
  agency: 'Doorway',
  office: 'Doorway Northcote',
  address: { unit: '3', number: '27', street: 'Wren Mews', suburb: 'Northcote', state: 'VIC', postcode: '3070' },
  addressLine: '3/27 Wren Mews, Northcote VIC 3070',
  type: 'Townhouse',
  beds: 2,
  baths: 1,
  cars: 1,
  internalArea: 112, // m², from the floor plan
  landArea: 165, // m²
  priceGuide: { min: 780000, max: 850000, text: '$780,000 – $850,000', soiDate: '8 Dec 2026', soiDateISO: '2026-12-08' },
  auction: { text: 'Saturday 20 December 2026, 11:00 am, on site', short: 'SAT 20 DEC · 11:00 AM', iso: '2026-12-20T11:00:00+11:00' },
  inspections: [
    { short: 'SAT 13 DEC · 10:30–11:00 AM', text: 'Saturday 13 December, 10:30–11:00 am', start: '20261213T103000', end: '20261213T110000', file: 'inspection-2026-12-13.ics' },
    { short: 'WED 17 DEC · 5:30–6:00 PM', text: 'Wednesday 17 December, 5:30–6:00 pm', start: '20261217T173000', end: '20261217T180000', file: 'inspection-2026-12-17.ics' },
  ],
  status: 'For sale by auction. Not under offer.',
  conditions: {
    preAuction: 'Pre-auction offers are considered if made in writing on the vendor\'s contract of sale.',
    deposit: '10%',
    settlement: '60 days',
    ocFees: '$1,240 per quarter',
  },
  agent: { name: 'Doorway Northcote sales team', phone: '0491 570 156', email: 'northcote@doorway.example' },
};

export const fmt = (n) => '$' + n.toLocaleString('en-AU');
