// Farmer home, in four arrangements of the same real dashboard fields.
import { ClipboardList, House, LayoutDashboard, Lightbulb, Megaphone, Sprout, Syringe } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { messages, myCases, profile } from '../../api/farmer'
import type { CaseRow } from '../../api/livestock'
import { PageBar } from '../../components/field/PageBar'
import { ReportForm } from '../../components/field/ReportForm'
import { CaseList, dueSoon, FarmBadge, FarmCard, MessageList, open, Section, Tips, VaccineList } from './parts'
import '../../components/field/field.css'
import './farmer.css'

interface Props {
  cases: CaseRow[]
  report: React.ReactNode
}

const VERSIONS = ['Cards', 'Board', 'Tabs', 'Tiles']
const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
const NAV = [
  ['top', 'Home', House],
  ['cases', 'Cases', ClipboardList],
  ['vaccines', 'Vaccines', Syringe],
  ['messages', 'Messages', Megaphone],
] as const

export default function FarmerHome() {
  const { version = 'a' } = useParams()
  const [sent, setSent] = useState<CaseRow[]>([])
  const [notice, setNotice] = useState('')
  const Layout = { a: Cards, b: Board, c: Tabs, d: Tiles }[version]
  if (!Layout) return <Navigate to="/farmer/home/a" replace />

  const report = (
    <div className="fm-report">
      <ReportForm onSent={(row, message) => { setSent((rows) => [row, ...rows]); setNotice(message) }} />
      {notice && <p className="f-sent" role="status">{notice}</p>}
    </div>
  )
  return (
    <>
      <PageBar title="Farmer home" base="/farmer/home" versions={VERSIONS} />
      <div className="fm-backdrop" aria-hidden />
      <Layout cases={[...sent, ...myCases]} report={report} />
    </>
  )
}

/** A: one column, everything in reading order, bottom bar to jump. */
function Cards({ cases, report }: Props) {
  return (
    <main className="fm-column" id="top">
      <FarmCard cases={cases} />
      {report}
      <Section id="cases" title="My cases" note={`${open(cases).length} open`}><CaseList cases={cases} /></Section>
      <Section id="vaccines" title="Vaccinations"><VaccineList /></Section>
      <Section id="messages" title="Messages"><MessageList /></Section>
      <Section title="Keep disease out"><Tips /></Section>
      <nav className="fm-nav glass" aria-label="Sections">
        {NAV.map(([id, label, Icon]) => <button key={id} onClick={() => jump(id)}><Icon size={22} aria-hidden />{label}</button>)}
      </nav>
    </main>
  )
}

/** B: a side rail and a wide board, for a farmer on a computer. */
function Board({ cases, report }: Props) {
  const stats = [
    ['Open cases', open(cases).length],
    ['Vaccines due', dueSoon().length],
    ['Messages', messages.length],
    ['Animals', profile.animal_count],
  ] as const
  return (
    <div className="fm-board" id="top">
      <nav className="fm-rail glass" aria-label="Sections">
        <p><Sprout size={22} aria-hidden />{profile.farm_name}</p>
        {NAV.map(([id, label, Icon]) => <button key={id} onClick={() => jump(id)}><Icon size={20} aria-hidden />{label}</button>)}
      </nav>
      <main className="fm-board-main">
        <dl className="fm-stats">
          {stats.map(([label, value]) => <div key={label} className="fm-card"><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <div className="fm-cols">
          <div className="fm-stack">
            <Section id="cases" title="My cases" note={`${open(cases).length} open`}>{report}<CaseList cases={cases} /></Section>
            <Section id="messages" title="Messages"><MessageList /></Section>
          </div>
          <div className="fm-stack">
            <FarmCard cases={cases} />
            <Section id="vaccines" title="Vaccinations"><VaccineList /></Section>
          </div>
        </div>
        <Section title="Keep disease out"><Tips /></Section>
      </main>
    </div>
  )
}

const TABS = [
  ['today', 'Today', LayoutDashboard],
  ['cases', 'Cases', ClipboardList],
  ['vaccines', 'Vaccines', Syringe],
  ['messages', 'Messages', Megaphone],
] as const

/** C: one thing at a time, so nothing needs a long scroll. */
function Tabs({ cases, report }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('today')
  const urgent = messages.find((m) => m.message_type === 'emergency')
  return (
    <main className="fm-column">
      <header className="fm-card fm-strip">
        <div>
          <h2>{profile.farm_name}</h2>
          <p className="small muted">{profile.village}, {profile.taluka}</p>
        </div>
        <FarmBadge cases={cases} />
      </header>
      <div className="fm-tabs glass" role="tablist" aria-label="Sections">
        {TABS.map(([id, label, Icon]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><Icon size={20} aria-hidden />{label}</button>
        ))}
      </div>
      <div className="fm-stack" role="tabpanel">
        {tab === 'today' && (
          <>
            {urgent && <p className="fm-card tone-red"><strong>{urgent.title}</strong><span>{urgent.content}</span></p>}
            <Section title="Open cases"><CaseList cases={open(cases)} /></Section>
            {dueSoon().length > 0 && <Section title="Vaccines due"><VaccineList list={dueSoon()} /></Section>}
            <Section title="Keep disease out"><Tips /></Section>
          </>
        )}
        {tab === 'cases' && <CaseList cases={cases} />}
        {tab === 'vaccines' && <VaccineList />}
        {tab === 'messages' && <MessageList />}
      </div>
      <div className="fm-dock">{report}</div>
    </main>
  )
}

const TILES = [
  ['cases', 'My cases', ClipboardList],
  ['vaccines', 'Vaccines', Syringe],
  ['messages', 'Messages', Megaphone],
  ['tips', 'Tips', Lightbulb],
] as const

/** D: four large buttons with counts, for quick use in the shed. */
function Tiles({ cases, report }: Props) {
  const [tile, setTile] = useState<(typeof TILES)[number][0]>('cases')
  const count = { cases: open(cases).length, vaccines: dueSoon().length, messages: messages.length, tips: 0 }
  const note = { cases: 'open', vaccines: 'due', messages: 'received', tips: '' }
  return (
    <main className="fm-column">
      <FarmCard cases={cases} />
      {report}
      <div className="fm-tiles" role="group" aria-label="Sections">
        {TILES.map(([id, label, Icon]) => (
          <button key={id} className="fm-card" aria-pressed={tile === id} onClick={() => setTile(id)}>
            <Icon size={34} aria-hidden />
            <strong>{label}</strong>
            <span className="small muted">{note[id] ? `${count[id]} ${note[id]}` : 'Keep disease out'}</span>
          </button>
        ))}
      </div>
      <Section title={TILES.find(([id]) => id === tile)![1]}>
        {tile === 'cases' && <CaseList cases={cases} />}
        {tile === 'vaccines' && <VaccineList />}
        {tile === 'messages' && <MessageList />}
        {tile === 'tips' && <Tips />}
      </Section>
    </main>
  )
}
