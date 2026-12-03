const stages = [
  { k: 'new', n: 'New', c: 'sky' },
  { k: 'talking', n: 'Talking', c: 'violet' },
  { k: 'visit', n: 'Visit booked', c: 'sun' },
  { k: 'visited', n: 'Visited', c: 'mint' },
  { k: 'nego', n: 'Negotiation', c: 'pink' },
  { k: 'won', n: 'Won', c: 'mint' },
];

export const SAMPLE = {
  IN: {
    cur: '₹',
    areas: ['Baner', 'Wakad'],
    credits: { used: 1312, total: 2000 },
    stages,
    props: [
      { id: 'p1', name: 'Skyline Habitat', loc: 'Baner, Pune', type: '2 & 3 BHK', from: '₹89 L', status: 'New launch', img: 1, views: 412, leads: 38 },
      { id: 'p2', name: 'Riverside Greens', loc: 'Kharadi, Pune', type: '3 BHK', from: '₹1.32 Cr', status: 'Under construction', img: 3, views: 268, leads: 21 },
      { id: 'p3', name: 'The Crest', loc: 'Hinjewadi Ph 1', type: '2 BHK', from: '₹72 L', status: 'Ready', img: 2, views: 190, leads: 17 },
      { id: 'p4', name: 'Aranya Residences', loc: 'Wakad, Pune', type: '2 & 3 BHK', from: '₹84 L', status: 'Pre-launch', img: 5, views: 96, leads: 9 },
    ],
    leads: [
      { id: 'l1', name: 'Priya Sharma', ini: 'PS', src: 'instagram', srcN: 'Instagram DM', stage: 'visit', score: 86, prop: 'p1', budget: '₹1 – 1.2 Cr', need: '3 BHK · Baner', when: 'Sat 11:00 AM', last: '2m', note: 'Opened Skyline link 3×, spent 6m on floor plans' },
      { id: 'l2', name: 'Arjun Kulkarni', ini: 'AK', src: 'whatsapp', srcN: 'WhatsApp', stage: 'talking', score: 72, prop: 'p2', budget: '₹1.4 Cr', need: '3 BHK · Kharadi', when: '', last: '14m', note: 'Asked about home loan tie-ups' },
      { id: 'l3', name: 'Sneha Patil', ini: 'SP', src: 'meta', srcN: 'Meta lead ad', stage: 'new', score: 41, prop: 'p3', budget: '₹75 L', need: '2 BHK · Hinjewadi', when: '', last: '38m', note: 'Filled the ready-flats form' },
      { id: 'l4', name: 'Vikram Joshi', ini: 'VJ', src: 'google', srcN: 'Google Business', stage: 'visited', score: 64, prop: 'p1', budget: '₹1.1 Cr', need: '3 BHK', when: '', last: '1h', note: 'Visited Sunday. Spouse wants a higher floor' },
      { id: 'l5', name: 'Neha & Rahul Desai', ini: 'ND', src: 'facebook', srcN: 'Facebook comment', stage: 'nego', score: 91, prop: 'p2', budget: '₹1.5 Cr', need: '3 BHK · river view', when: '', last: '3h', note: 'Asked for the final price on the 14th floor' },
      { id: 'l6', name: 'Aditya Rao', ini: 'AR', src: 'sheets', srcN: 'Google Sheet', stage: 'new', score: 22, prop: 'p4', budget: '₹90 L', need: '2 BHK · Wakad', when: '', last: '5h', note: 'Imported from the expo sheet' },
      { id: 'l7', name: 'Kavya Iyer', ini: 'KI', src: 'youtube', srcN: 'YouTube comment', stage: 'talking', score: 55, prop: 'p1', budget: '—', need: '2 BHK', when: '', last: '6h', note: 'Commented on the Baner walkthrough' },
    ],
    threads: [
      { id: 't1', lead: 'l1', k: 'instagram', kind: 'dm', who: 'Priya Sharma', time: '2m', q: 'Hi! Is the 3 BHK in Skyline Habitat still available? What’s the price?', st: 'booked' },
      { id: 't2', lead: 'l7', k: 'youtube', kind: 'comment', who: 'Kavya Iyer', time: '1m', q: 'What is the carpet area of the 2 BHK?', st: 'queued' },
      { id: 't3', lead: 'l5', k: 'facebook', kind: 'comment', who: 'Neha Desai', time: '3h', q: 'Can you share the final price for the 14th floor river facing?', st: 'handoff' },
      { id: 't4', lead: 'l2', k: 'whatsapp', kind: 'dm', who: 'Arjun Kulkarni', time: '14m', q: 'Which banks are approved for a loan?', st: 'replied' },
      { id: 't5', lead: 'l4', k: 'google', kind: 'review', who: 'Vikram Joshi', time: '1h', q: 'Rohan was patient and showed us 3 projects in one day.', st: 'replied' },
      { id: 't6', lead: null, k: 'instagram', kind: 'comment', who: 'pune.homes.hunt', time: '2h', q: 'Price?', st: 'replied' },
      { id: 't7', lead: null, k: 'telegram', kind: 'dm', who: 'Manish T.', time: '4h', q: 'Any 2 BHK under 80L near Hinjewadi?', st: 'replied' },
    ],
    chat: [
      { f: 'c', t: 'Hi! Is the 3 BHK in Skyline Habitat still available? What’s the price?', at: '9:12 PM' },
      { f: 'ai', t: 'Hi Priya. Yes — 3 BHKs at Skyline Habitat, Baner start at ₹1.12 Cr (1,380 sq ft, possession Dec 2027). Here is the full project with floor plans.', at: '9:12 PM' },
      { f: 'link', p: 'p1' },
      { f: 'ai', t: 'Would a site visit help? Saturday 11:00 AM and Sunday 4:30 PM are open.', at: '9:12 PM' },
      { f: 'c', t: 'Saturday 11 works.', at: '9:15 PM' },
      { f: 'ai', t: 'Done — Saturday 11:00 AM at the Skyline sales office, Baner.', at: '9:15 PM' },
    ],
    services: [
      { k: 'ads', n: 'Run ads for me', d: 'Meta + Google lead ads, managed by LTAB', p: 'Service fee 15% of spend', c: 'violet' },
      { k: 'video', n: 'AI property video', d: '30–45s reel from your brochure and photos', p: '₹2,499 / video', c: 'pink' },
      { k: 'creative', n: 'Ad creatives', d: '6 static posts + 3 stories, on-brand', p: '₹1,499 / set', c: 'sun' },
      { k: 'shoot', n: 'Walkthrough edit', d: 'Send your phone footage, we cut it', p: '₹1,999 / video', c: 'sky' },
    ],
    adPkgs: [
      { k: 'a5', n: 'Launch', spend: '₹5,000', reach: '18k – 30k people', leads: '15 – 30 leads' },
      { k: 'a10', n: 'Grow', spend: '₹10,000', reach: '40k – 65k people', leads: '35 – 60 leads', pop: true },
      { k: 'a15', n: 'Dominate', spend: '₹15,000', reach: '60k – 95k people', leads: '55 – 90 leads' },
      { k: 'custom', n: 'Custom', spend: 'Up to ₹1,00,000+', reach: 'Planned with you', leads: 'Planned with you' },
    ],
    camp: { name: 'Skyline Habitat · Lead ads', spend: '₹6,240', of: '₹10,000', leads: 34, cpl: '₹184', days: 18 },
    feePct: 15,
  },
  US: {
    cur: '$',
    areas: ['Mueller', 'East Austin'],
    credits: { used: 1312, total: 2000 },
    stages,
    props: [
      { id: 'p1', name: 'The Linden at Mueller', loc: 'Mueller, Austin', type: '2 & 3 bd condos', from: '$412K', status: 'New launch', img: 1, views: 412, leads: 38 },
      { id: 'p2', name: 'Barton Ridge', loc: 'South Austin', type: '3 bd townhomes', from: '$589K', status: 'Under construction', img: 3, views: 268, leads: 21 },
      { id: 'p3', name: 'Cedar Lofts', loc: 'Cedar Park', type: '2 bd lofts', from: '$349K', status: 'Ready', img: 2, views: 190, leads: 17 },
      { id: 'p4', name: 'Oakmont Reserve', loc: 'Round Rock', type: '3 & 4 bd homes', from: '$498K', status: 'Pre-launch', img: 5, views: 96, leads: 9 },
    ],
    leads: [
      { id: 'l1', name: 'Emily Carter', ini: 'EC', src: 'instagram', srcN: 'Instagram DM', stage: 'visit', score: 86, prop: 'p1', budget: '$450 – 500K', need: '3 bd · Mueller', when: 'Sat 11:00 AM', last: '2m', note: 'Opened the Linden link 3×' },
      { id: 'l2', name: 'Jake Miller', ini: 'JM', src: 'whatsapp', srcN: 'WhatsApp', stage: 'talking', score: 72, prop: 'p2', budget: '$600K', need: '3 bd townhome', when: '', last: '14m', note: 'Asked about lender incentives' },
      { id: 'l3', name: 'Sofia Ramirez', ini: 'SR', src: 'meta', srcN: 'Meta lead ad', stage: 'new', score: 41, prop: 'p3', budget: '$360K', need: '2 bd · Cedar Park', when: '', last: '38m', note: 'Filled the move-in ready form' },
      { id: 'l4', name: 'David Nguyen', ini: 'DN', src: 'google', srcN: 'Google Business', stage: 'visited', score: 64, prop: 'p1', budget: '$480K', need: '3 bd', when: '', last: '1h', note: 'Toured Sunday. Partner wants the top floor' },
      { id: 'l5', name: 'Megan & Chris Lee', ini: 'ML', src: 'facebook', srcN: 'Facebook comment', stage: 'nego', score: 91, prop: 'p2', budget: '$620K', need: '3 bd · end unit', when: '', last: '3h', note: 'Asked for the best price on the end unit' },
      { id: 'l6', name: 'Tyler Brooks', ini: 'TB', src: 'sheets', srcN: 'Google Sheet', stage: 'new', score: 22, prop: 'p4', budget: '$520K', need: '4 bd · Round Rock', when: '', last: '5h', note: 'Imported from the open-house sheet' },
      { id: 'l7', name: 'Ashley Moore', ini: 'AM', src: 'youtube', srcN: 'YouTube comment', stage: 'talking', score: 55, prop: 'p1', budget: '—', need: '2 bd', when: '', last: '6h', note: 'Commented on the Mueller walkthrough' },
    ],
    threads: [
      { id: 't1', lead: 'l1', k: 'instagram', kind: 'dm', who: 'Emily Carter', time: '2m', q: 'Hi! Is the 3 bed at The Linden still available?', st: 'booked' },
      { id: 't2', lead: 'l7', k: 'youtube', kind: 'comment', who: 'Ashley Moore', time: '1m', q: 'What’s the square footage on the 2 bed?', st: 'queued' },
      { id: 't3', lead: 'l5', k: 'facebook', kind: 'comment', who: 'Megan Lee', time: '3h', q: 'Can you share your best price on the end unit?', st: 'handoff' },
      { id: 't4', lead: 'l2', k: 'whatsapp', kind: 'dm', who: 'Jake Miller', time: '14m', q: 'Which lenders have incentives?', st: 'replied' },
      { id: 't5', lead: 'l4', k: 'google', kind: 'review', who: 'David Nguyen', time: '1h', q: 'Patient tour across three communities.', st: 'replied' },
      { id: 't6', lead: null, k: 'instagram', kind: 'comment', who: 'atx.house.hunt', time: '2h', q: 'Price?', st: 'replied' },
      { id: 't7', lead: null, k: 'telegram', kind: 'dm', who: 'Marcus T.', time: '4h', q: 'Any 2 bed under 380K near Cedar Park?', st: 'replied' },
    ],
    chat: [
      { f: 'c', t: 'Hi! Is the 3 bed at The Linden still available?', at: '9:12 PM' },
      { f: 'ai', t: 'Yes — 3 bed condos at The Linden, Mueller start at $489K.', at: '9:12 PM' },
      { f: 'link', p: 'p1' },
      { f: 'c', t: 'Saturday 11 works.', at: '9:15 PM' },
    ],
    services: [
      { k: 'ads', n: 'Run ads for me', d: 'Meta + Google lead ads, managed by LTAB', p: 'Service fee 15% of spend', c: 'violet' },
      { k: 'video', n: 'AI property video', d: '30–45s reel from your brochure and photos', p: '$79 / video', c: 'pink' },
      { k: 'creative', n: 'Ad creatives', d: '6 static posts + 3 stories, on-brand', p: '$49 / set', c: 'sun' },
      { k: 'shoot', n: 'Walkthrough edit', d: 'Send your phone footage, we cut it', p: '$59 / video', c: 'sky' },
    ],
    adPkgs: [
      { k: 'a5', n: 'Launch', spend: '$500', reach: '12k – 20k people', leads: '8 – 15 leads' },
      { k: 'a10', n: 'Grow', spend: '$1,000', reach: '25k – 40k people', leads: '18 – 32 leads', pop: true },
      { k: 'a15', n: 'Dominate', spend: '$1,500', reach: '40k – 60k people', leads: '28 – 48 leads' },
      { k: 'custom', n: 'Custom', spend: 'Up to $10,000+', reach: 'Planned with you', leads: 'Planned with you' },
    ],
    camp: { name: 'The Linden · Lead ads', spend: '$624', of: '$1,000', leads: 34, cpl: '$18', days: 18 },
    feePct: 15,
  },
};

export function propById(data, id) {
  return data.props.find((item) => item.id === id) || data.props[0];
}
