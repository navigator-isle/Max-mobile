export const SAMPLES = {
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
