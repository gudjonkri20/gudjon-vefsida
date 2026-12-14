/**
 * The systems Guðjón has built at Icelandia, grouped the way the homepage's
 * Work section shows them. The chat assistant reads this same list
 * (netlify/functions/_chatContext.ts), so what a visitor sees and what the
 * assistant says come from one place.
 *
 * Internal systems are described only as far as the company is comfortable
 * with: no internal names, client names, URLs or numbers. Keep new entries
 * at that level.
 *
 * Counts are never written by hand anywhere: use systemCount() and
 * liveSystemCount().
 */

export interface System {
  name: string;
  text: string;
  /** Built, but not running at the moment. */
  paused?: boolean;
}

export interface SystemGroup {
  key: 'assist' | 'mcp' | 'auto' | 'dash' | 'data' | 'rep';
  label: string;
  blurb: string;
  items: System[];
}

export const systemGroups: SystemGroup[] = [
  {
    key: 'assist',
    label: 'Customer assistants',
    blurb: 'AI assistants that talk to travellers on the company’s websites.',
    items: [
      { name: 'Icelandia assistant', text: 'Tour questions in around ten languages, live tour status, Flybus schedules and secure booking lookup on icelandia.com, with hand-off to a person.' },
      { name: 'Flybus assistant', text: 'Airport-transfer help on flybus.is. Works out the direction from the flight time and looks up bookings.' },
      { name: 'Dive.is assistant', text: 'Safety, equipment and eligibility questions for diving and snorkelling tours on dive.is.' },
    ],
  },
  {
    key: 'mcp',
    label: 'Claude connectors',
    blurb: 'Staff ask the company’s own data in plain language from Claude, behind company sign-in.',
    items: [
      { name: 'Sales cube', text: 'Sales and bookings, down to a single order number.' },
      { name: 'Finance cube', text: 'Finance figures, with access split by role.' },
      { name: 'Profitability', text: 'Margins per tour and product.' },
      { name: 'Marketing warehouse', text: 'Campaigns and marketing data.' },
      { name: 'Web performance', text: 'Traffic and conversion on the websites.' },
      { name: 'Chatbot analytics', text: 'How the customer assistants are used and rated.' },
      { name: 'Finance system, read-only', text: 'Questions to the accounting system, without write access.' },
      { name: 'AI policy register', text: 'The company’s AI policy and approved tools, searchable.' },
    ],
  },
  {
    key: 'auto',
    label: 'Automations',
    blurb: 'Work that used to be done by hand, now done by software, with checks that hand anything odd to a person.',
    items: [
      { name: 'Email to booking', text: 'Partner booking emails become checked bookings in the reservation system.' },
      { name: 'Partner reports to bookings', text: 'Sales reports from partners turned into bookings, with rules per channel.' },
      { name: 'Offer engine', text: 'Private-tour and transfer quotes drafted from customer emails, by the company’s pricing rules.' },
    ],
  },
  {
    key: 'dash',
    label: 'Dashboards and screens',
    blurb: 'Live numbers on desks and on the office walls.',
    items: [
      { name: 'Chatbot dashboards', text: 'Conversations, topics and ratings for each assistant, with a TV mode.' },
      { name: 'Check-in dashboard', text: 'Check-ins per departure, as they happen.' },
      { name: 'Tour availability screens', text: 'Seats left on today’s tours, on screens in the offices.' },
      { name: 'Office screens', text: 'Operations information on wall screens.' },
      { name: 'Reseller sales dashboard', text: 'Sales through a reseller partner.' },
      { name: 'Connector usage', text: 'How the Claude connectors are used across the company.' },
    ],
  },
  {
    key: 'data',
    label: 'Data and machine learning',
    blurb: 'The parts nobody sees, that keep the rest honest.',
    items: [
      { name: 'Nightly knowledge sync', text: 'Rebuilds what the assistants know from the websites, every night.' },
      { name: 'Demand forecasting', text: 'Per-tour forecasts with nightly retraining and a written daily briefing. Paused for now.', paused: true },
    ],
  },
  {
    key: 'rep',
    label: 'Reports',
    blurb: 'Sent on a schedule, so nobody has to remember.',
    items: [
      { name: 'Answer-quality report', text: 'Every week, the assistant answers customers marked as unhelpful, for review.' },
      { name: 'Partner report', text: 'A monthly report for a sales partner.' },
    ],
  },
];

export const systemCount = (): number =>
  systemGroups.reduce((n, g) => n + g.items.length, 0);

export const liveSystemCount = (): number =>
  systemGroups.reduce((n, g) => n + g.items.filter((s) => !s.paused).length, 0);
