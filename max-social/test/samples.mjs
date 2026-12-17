export const SAMPLES = {
  // 17 Dec 2026 (Mark): a featured Gunpla kit with its Hobby Isle picture
  kitpic: {
    page: 'gundam', template: 'kitcard', title: 'RG Force Impulse Spec II', source_line: 'Source: Hobby Isle',
    caption: 'A Gunpla kit with its picture.\n\nSee all RG Gunpla >> https://hobbyisle.com/gundam/real-grade-list/',
    data: { image: '/images/rg-force-impulse-gundam-spec-ii-md.webp', series: 'Mobile Suit Gundam SEED Destiny', specs: [ { label: 'Grade', value: 'RG' }, { label: 'Scale', value: '1/144' }, { label: 'Released', value: 'Feb 2024' }, { label: 'Type', value: 'Regular' } ], highlights: ['Three Impulse silhouettes', 'Advanced MS Joint inner frame', 'Rainbow-coloured stand base'] },
    facts: [ { text: 'RG 1/144 released 2024-02', must_appear: ['RG', '1/144'], sources: ['https://hobbyisle.com/gundam/real-grade-list/'] } ],
  },
  // 15 Dec 2026 (Mark): richer post types — no quiz
  didyouknow2: {
    template: 'didyouknow', title: 'COLREGs, 1972', source_line: 'Source: IMO, COLREG 1972',
    caption: 'The COLREGs. Share with your crew.',
    data: { rows: [ { key: '1', text: 'Adopted 20 October 1972', sub: 'They replaced the Collision Regulations of 1960, which were adopted with SOLAS 1960.' }, { key: '2', text: 'In force 15 July 1977', sub: 'Rule 1 applies to all vessels on the high seas and connected waters.' }, { key: '3', text: '41 rules, four annexes', sub: 'Rule 10 gives guidance on safe speed and traffic separation schemes.' }, { key: '4', text: 'First traffic scheme: 1967' } ] },
  },
  mythfact: {
    template: 'mythfact', title: 'Where do the COLREGs apply?', source_line: 'Source: IMO, COLREG 1972',
    caption: 'A common belief about the COLREGs. Share with your crew.',
    data: { myth: 'The COLREGs only apply in open sea, far from land.', fact: 'Rule 1 says the rules apply to all vessels upon the high seas and in all waters connected to the high seas that are navigable by seagoing vessels.', points: ['Rule 2 covers the responsibility of the master, owner and crew.', 'Rule 3 gives the definitions used in all the rules.'] },
  },
  keynumbers: {
    template: 'keynumbers', title: 'COLREGs at a glance', source_line: 'Source: IMO, COLREG 1972',
    caption: 'The COLREGs in numbers. Share with your crew.',
    data: { items: [ { value: '41', label: 'rules', sub: 'Six sections, Parts A to F, and four annexes.' }, { value: '1972', label: 'adopted', sub: '20 October 1972, replacing the 1960 rules.' }, { value: '1977', label: 'in force', sub: '15 July 1977.' }, { value: '1967', label: 'first TSS', sub: 'The first traffic separation scheme, in the Dover Strait.' } ] },
  },
  onboard: {
    template: 'onboard', title: 'Load lines on board', source_line: 'Source: IMO, Load Lines 1966',
    caption: 'What the Load Lines Convention means on board. Share with your crew.',
    data: { items: [ { head: 'The marks', text: 'Load lines are marked amidships on each side of the ship, so the freeboard can be checked at a glance.' }, { head: 'Zones and seasons', text: 'The limits change with the zone and season the ship sails through, so check them against the voyage plan.' }, { head: 'The certificate', text: 'The ship carries an International Load Line Certificate.' } ] },
  },
  qa: {
    template: 'qa', title: 'MARPOL: Annex I or Annex VI?', source_line: 'Source: IMO, MARPOL',
    caption: 'A question seafarers ask. Share with your crew.',
    data: { question: 'What is the difference between MARPOL Annex I and Annex VI?', answer: ['Annex I covers prevention of pollution by oil, from operational measures and from accidental discharges.', 'Annex VI covers the prevention of air pollution from ships. It entered into force on 19 May 2005.'] },
  },
  keyfacts: {
    template: 'keyfacts', title: 'MLC 2006 at a glance', source_line: 'Source: ILO, MLC 2006',
    caption: 'The Maritime Labour Convention 2006 at a glance. Share with your crew.',
    data: {
      cols: { a: { label: 'Adopted', value: '23 Feb 2006', sub: ['ILO, Geneva'] }, b: { label: 'In force', value: '20 Aug 2013', sub: ['30 ratifications,', '33% of world tonnage'] } },
      blocks: [{ label: 'Applies to', lines: ['Ships ordinarily engaged in', 'commercial activities'], sub: ['Excludes fishing, dhows and junks, warships'] }],
      list: { label: 'The Code: 5 Titles', items: ['Minimum requirements to work', 'Conditions of employment', 'Accommodation, food, recreation', 'Health, medical care, welfare', 'Compliance and enforcement'] },
    },
  },
  checklist: {
    template: 'checklist', title: 'Monthly drills and inspections', source_line: 'Source: SOLAS Regulations III/19, III/20',
    caption: 'Monthly SOLAS drills and inspections. Share with your crew.',
    data: { items: [
      { head: 'Abandon ship drill', sub: ['Every crew member, at least once', 'every month'] },
      { head: 'Fire drill', sub: ['Every crew member, at least once', 'every month'] },
      { head: 'Inspect life-saving appliances', sub: ['Including lifeboat equipment,', 'using the checklist, every month'] },
      { head: 'Record the inspection', sub: ['Enter the report in the log-book'] } ] },
  },
  timeline: {
    template: 'timeline', title: 'STCW over the years', source_line: 'Source: IMO, STCW Convention',
    caption: 'STCW milestones. Share with your crew.',
    data: { items: [
      { year: '1978', head: 'Convention adopted', sub: '7 July 1978' }, { year: '1984', head: 'Enters into force', sub: '28 April 1984' },
      { year: '2010', head: 'Manila amendments adopted', sub: '25 June 2010' }, { year: '2012', head: 'Manila amendments in force', sub: '1 January 2012' } ] },
  },
  didyouknow: {
    template: 'didyouknow', title: 'MARPOL has 6 annexes', source_line: 'Source: IMO, MARPOL Annexes I to VI',
    caption: 'The six MARPOL annexes. Share with your crew.',
    data: { rows: [ { key: 'I', text: 'Oil' }, { key: 'II', text: 'Noxious liquid substances in bulk' }, { key: 'III', text: 'Harmful substances in packaged form' }, { key: 'IV', text: 'Sewage' }, { key: 'V', text: 'Garbage' }, { key: 'VI', text: 'Air pollution' } ] },
  },
};
