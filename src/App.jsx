import { useEffect, useMemo, useState } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import './App.css'
import './polish.css'
import { productApi } from './lib/productApi'

const leads = [
  { name: 'Aarav Mehta', initials: 'AM', place: 'Kashmir', value: '₹1.84L', stage: 'Itinerary sent', color: '#f3c66b', language: 'Hindi', time: '2m' },
  { name: 'Sara Khan', initials: 'SK', place: 'Umrah', value: '₹2.40L', stage: 'AI qualifying', color: '#a8deba', language: 'Urdu', time: '8m' },
  { name: 'Rohan & Maya', initials: 'RM', place: 'Bali', value: '₹3.10L', stage: 'Human review', color: '#a8c7ef', language: 'English', time: '17m' },
  { name: 'Neha Gupta', initials: 'NG', place: 'Dubai', value: '₹1.28L', stage: 'Follow-up due', color: '#efb1bd', language: 'Hinglish', time: '31m' },
]

const automations = [
  { icon: '✦', name: 'New inquiry concierge', trigger: 'Inbound message', runs: 284, success: 98.6, active: true },
  { icon: '↗', name: 'Itinerary delivery check', trigger: '2 hours after send', runs: 126, success: 96.8, active: true },
  { icon: '◷', name: 'Trip reminder sequence', trigger: '7 days before trip', runs: 73, success: 100, active: true },
  { icon: '⌁', name: 'Cold lead revival', trigger: 'No reply for 48 hours', runs: 91, success: 88.4, active: false },
]

const nav = [['overview','Overview'], ['inbox','AI Inbox'], ['journey','Journey Builder'], ['automation','Automations']]
const heroSlides = [
  { place:'Kashmir · India', title:'Dal Lake at first light', image:'/assets/kashmir-hero-v2.png', cardImage:'/assets/kashmir-experience-v1.png', lead:'New Kashmir enquiry', detail:'Hindi · Anniversary · ₹1.5–2L', score:92 },
  { place:'Bali · Indonesia', title:'Ubud, shaped around you', image:'/assets/bali-hero-v2.png', cardImage:'/assets/bali-experience-v1.png', lead:'Bali honeymoon request', detail:'English · Wellness · ₹2.8–3.5L', score:88 },
  { place:'Makkah · Saudi Arabia', title:'A journey with purpose', image:'/assets/umrah-hero-v2.png', cardImage:'/assets/umrah-experience-v1.png', lead:'Family Umrah enquiry', detail:'Urdu · 6 travellers · ₹6–7L', score:95 },
]

function Icon({ name }) {
  const paths = { overview:'M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-4H4v4Zm10-12h6V4h-6v4Z', inbox:'M4 4h16v13H7l-3 3V4Zm4 5h8M8 13h5', journey:'M4 19c5-8 11 0 16-10M5 6h.01M19 18h.01', automation:'M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83' }
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
}

function Sidebar({ active, setActive, open, setOpen }) {
  return <aside className={`side ${open ? 'open' : ''}`}>
    <button className="close-mobile" onClick={() => setOpen(false)} aria-label="Close navigation">×</button>
    <div className="brand"><span className="brand-mark">s</span><span>safar<span className="dot">.</span>ai</span></div>
    <div className="workspace"><div className="avatar">ST</div><div><b>Shera Travels</b><small>Growth workspace</small></div><span>⌄</span></div>
    <nav aria-label="Main navigation">
      <p>WORKSPACE</p>
      {nav.map(([id,label]) => <button key={id} className={active===id?'active':''} onClick={() => {setActive(id);setOpen(false)}}><Icon name={id}/>{label}{id==='inbox'&&<em>4</em>}</button>)}
      <p>INTELLIGENCE</p>
      <button onClick={() => toast('Knowledge sources are synced in demo mode')}><span className="nav-glyph">⌘</span>Knowledge</button>
      <button onClick={() => toast('Analytics snapshot is up to date')}><span className="nav-glyph">⌁</span>Analytics</button>
    </nav>
    <div className="connect-card"><span className="live-dot"/><b>WhatsApp sandbox</b><small>Baileys worker simulated</small><button onClick={() => toast.success('Demo channel health check passed')}>Check connection</button></div>
    <div className="profile"><div className="avatar warm">AK</div><div><b>Amar Khan</b><small>Administrator</small></div><span>•••</span></div>
  </aside>
}

function Topbar({ setOpen }) {
  return <header className="topbar"><button className="menu" onClick={()=>setOpen(true)} aria-label="Open navigation">☰</button><div><span className="pulse"/>All systems operational <i>• DEMO</i></div><div className="top-actions"><button aria-label="Search">⌕</button><button aria-label="Notifications">♢<em/></button><button className="primary" onClick={() => toast.success('New lead added to the demo queue')}>＋ Add lead</button></div></header>
}

function Overview({ setActive }) {
  const [slide,setSlide]=useState(0)
  const [paused,setPaused]=useState(false)
  useEffect(()=>{if(paused)return;const timer=setInterval(()=>setSlide(value=>(value+1)%heroSlides.length),6500);return()=>clearInterval(timer)},[paused])
  const scene=heroSlides[slide]
  return <>
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow">✦ AI-POWERED TRAVEL OPERATIONS</span><h1>Your agency,<br/><em>always in motion.</em></h1><p>Qualify leads, craft personal journeys and follow up in every customer’s language—directly on WhatsApp.</p><div className="hero-buttons"><button className="primary large" onClick={()=>setActive('inbox')}>Open AI inbox <span>→</span></button><button className="ghost large" onClick={()=>setActive('journey')}>Build an itinerary</button></div><div className="trust"><span>↗ 42% faster conversion</span><span>◎ 4 languages active</span></div></div>
      <div className="hero-visual" style={{backgroundImage:`linear-gradient(90deg,#24382f28,#14251e08),url('${scene.image}')`}} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}>
        <div className="live-run-card">
          <div className="run-head"><span><i/> LIVE AUTOMATION</span><b>{scene.lead}</b><small>Started 34 seconds ago</small></div>
          <div className="run-step complete"><i>✓</i><div><b>Lead qualified</b><small>{scene.detail}</small></div><time>0.8s</time></div>
          <div className="run-step complete"><i>✓</i><div><b>Preferences captured</b><small>Luxury stay · Vegetarian · Slow pace</small></div><time>1.2s</time></div>
          <div className="run-step active"><i>✦</i><div><b>Building personalised journey</b><small>Curating 5 days across Kashmir</small></div><time>Now</time></div>
          <div className="run-footer"><span>Safar AI agent</span><strong>{scene.score} <small>lead score</small></strong></div>
        </div>
        <div className="destination-tag"><span>{scene.place}</span><b>{scene.title}</b></div>
        <div className="hero-controls"><button onClick={()=>setSlide((slide+2)%3)} aria-label="Previous hero">←</button><div>{heroSlides.map((item,i)=><button key={item.place} className={i===slide?'active':''} onClick={()=>setSlide(i)} aria-label={`Show ${item.place}`}><i/></button>)}</div><button onClick={()=>setSlide((slide+1)%3)} aria-label="Next hero">→</button></div>
      </div>
    </section>
    <section className="metrics scroll-reveal">
      {[['284','Conversations','+18.2%'],['67','Qualified leads','+12.4%'],['43','Journeys created','+24.1%'],['₹18.4L','Pipeline value','+9.8%']].map((m,i)=><div key={m[1]}><span className={`metric-icon m${i}`}>{['◌','↗','✦','₹'][i]}</span><div><small>{m[1]}</small><b>{m[0]}</b></div><em>{m[2]}</em></div>)}
    </section>
    <section className="experience-strip scroll-reveal"><div className="experience-head"><div><span className="eyebrow">LIVE JOURNEY LAB</span><h2>Three markets. One intelligent workflow.</h2></div><button onClick={()=>setActive('journey')}>Explore journey studio →</button></div><div className="experience-grid">{heroSlides.map((item,i)=><button key={item.place} className="experience-card" onClick={()=>setSlide(i)} style={{backgroundImage:`linear-gradient(180deg,transparent 25%,#10231dda 100%),url('${item.cardImage}')`}}><span>0{i+1}</span><div><small>{item.place}</small><b>{item.title}</b><em>Open live scenario ↗</em></div></button>)}</div></section>
    <div className="grid-two scroll-reveal">
      <section className="panel conversations"><div className="panel-head"><div><h2>Live conversations</h2><p>AI is handling 3 conversations now</p></div><button onClick={()=>setActive('inbox')}>View inbox →</button></div>{leads.map((l,i)=><button className="lead-row" key={l.name} onClick={()=>setActive('inbox')}><span className="avatar" style={{background:l.color}}>{l.initials}</span><span><b>{l.name}</b><small>{l.place} · {l.language}</small></span><span className={`status s${i}`}>{l.stage}</span><span className="lead-value"><b>{l.value}</b><small>{l.time} ago</small></span></button>)}</section>
      <section className="panel activity"><div className="panel-head"><div><h2>Automation pulse</h2><p>Last 24 hours</p></div><span className="active-pill"><i/> Live</span></div><div className="donut-wrap"><div className="donut"><strong>94%</strong><span>automated</span></div><div className="legend"><span><i className="green"/>Handled by AI <b>267</b></span><span><i className="blue"/>Human assisted <b>14</b></span><span><i className="cream"/>Escalated <b>3</b></span></div></div><div className="pulse-footer"><span>↯ 18.6 hrs <small>team time saved</small></span><span>◷ 34 sec <small>avg. response</small></span></div></section>
    </div>
  </>
}

function Inbox() {
  const [selected,setSelected]=useState(0); const [text,setText]=useState(''); const [msgs,setMsgs]=useState(['Hi! We are planning a Kashmir trip in October for our anniversary.','Lovely choice! I can build a relaxed 5-day anniversary plan. Do you prefer boutique stays or luxury resorts?'])
  const send=async()=>{if(!text.trim())return;const body=text;setMsgs(x=>[...x,body]);setText('');try{const result=await productApi.sendMessage({conversationId:'demo-aarav',body,language:leads[selected].language});setMsgs(x=>[...x,result.reply||'Thanks — I’ve saved that preference and updated your journey draft. ✦'])}catch{setTimeout(()=>setMsgs(x=>[...x,'Thanks — I’ve saved that preference and updated your journey draft. ✦']),350)}}
  return <section className="page-section"><div className="page-title"><div><span className="eyebrow">AI CONCIERGE</span><h1>One inbox. Every journey.</h1><p>Multilingual conversations qualified and routed automatically.</p></div><span className="active-pill"><i/> 3 AI agents active</span></div><div className="inbox-shell"><aside className="contact-list">{leads.map((l,i)=><button className={selected===i?'selected':''} onClick={()=>setSelected(i)} key={l.name}><span className="avatar" style={{background:l.color}}>{l.initials}</span><span><b>{l.name}</b><small>{i?'Travel enquiry received':'Luxury resorts sound perfect…'}</small></span><time>{l.time}</time></button>)}</aside><main className="conversation"><div className="conv-head"><span className="avatar" style={{background:leads[selected].color}}>{leads[selected].initials}</span><div><b>{leads[selected].name}</b><small>WhatsApp · {leads[selected].language}</small></div><span className="ai-badge">✦ AI handling</span><button onClick={()=>toast.success('Conversation assigned to you')}>Take over</button></div><div className="messages">{msgs.map((m,i)=><div key={i} className={`bubble ${i%2?'outgoing':'incoming'}`}>{m}<small>{i%2?'Delivered · AI':'WhatsApp'}</small></div>)}</div><div className="reply"><button>＋</button><input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder="Reply or let AI continue…"/><button className="primary" onClick={send}>Send ↑</button></div></main><aside className="insights"><span className="eyebrow">LIVE INTELLIGENCE</span><div className="score-ring"><strong>92</strong><small>lead score</small></div><dl><dt>Intent</dt><dd>Anniversary trip</dd><dt>Budget</dt><dd>₹1.5L – ₹2L</dd><dt>Travel window</dt><dd>12–17 October</dd><dt>Preferences</dt><dd>Boutique · Scenic · Slow</dd></dl><button className="primary" onClick={()=>toast.success('Journey draft generated')}>✦ Generate journey</button></aside></div></section>
}

function Journey() {
  const [generated,setGenerated]=useState(false); const [form,setForm]=useState({destination:'Kashmir',days:'5',travellers:'2',style:'Slow luxury'});
  const itinerary=useMemo(()=>['Arrive in Srinagar · Dal Lake sunset','Old City stories · Mughal gardens','Gulmarg gondola · Alpine picnic','Pahalgam valley · Riverside dinner','Slow morning · Departure'],[])
  const generate=async(e)=>{e.preventDefault();setGenerated(true);try{await productApi.generateItinerary(form);toast.success('Journey generated by product API')}catch{toast.success('Journey generated in offline demo mode')}}
  return <section className="page-section"><div className="page-title"><div><span className="eyebrow">JOURNEY STUDIO</span><h1>From a message to a memory.</h1><p>Generate personal, editable itineraries in seconds.</p></div><button className="ghost" onClick={()=>toast('Draft saved locally')}>Save draft</button></div><div className="builder"><form className="builder-form" onSubmit={generate}><h2>Trip brief</h2><label>Destination<input value={form.destination} onChange={e=>setForm({...form,destination:e.target.value})}/></label><div className="form-row"><label>Days<input type="number" value={form.days} onChange={e=>setForm({...form,days:e.target.value})}/></label><label>Travellers<input type="number" value={form.travellers} onChange={e=>setForm({...form,travellers:e.target.value})}/></label></div><label>Travel style<select value={form.style} onChange={e=>setForm({...form,style:e.target.value})}><option>Slow luxury</option><option>Adventure</option><option>Family comfort</option><option>Spiritual</option></select></label><label>Notes<textarea defaultValue="Anniversary trip, boutique stays, vegetarian food, scenic experiences."/></label><button className="primary large" type="submit">✦ Generate with AI</button><small className="demo-note">Uses the product API when connected, with a curated offline fallback.</small></form><div className={`journey-preview ${generated?'generated':''}`}><div className="preview-photo"><div className="preview-overlay"><span>YOUR PERSONAL JOURNEY</span><h2>{form.destination},<br/>made for you.</h2><p>{form.days} days · {form.travellers} travellers · {form.style}</p></div></div><div className="timeline">{itinerary.slice(0,Number(form.days)||5).map((item,i)=><div key={item}><span>{String(i+1).padStart(2,'0')}</span><div><small>DAY {i+1}</small><b>{item}</b></div></div>)}</div><div className="preview-actions"><button className="ghost" onClick={()=>toast('PDF preview prepared')}>Preview PDF</button><button className="primary" onClick={()=>toast.success('Queued for WhatsApp delivery')}>Send on WhatsApp →</button></div></div></div></section>
}

function Automations() {
  const [rules,setRules]=useState(automations); const toggle=i=>setRules(r=>r.map((x,n)=>n===i?{...x,active:!x.active}:x));
  return <section className="page-section"><div className="page-title"><div><span className="eyebrow">AUTOMATION ENGINE</span><h1>Follow up without falling behind.</h1><p>Consent-aware sequences, reminders and handoffs that run around the clock.</p></div><button className="primary" onClick={()=>toast.success('New demo automation created')}>＋ New automation</button></div><div className="automation-banner"><div><span>✦</span><h2>1,284 actions automated</h2><p>Your team saved an estimated 18.6 hours this week.</p></div><div className="mini-bars">{[42,74,58,90,66,82,96].map((v,i)=><i key={i} style={{height:`${v}%`}}/>)}</div></div><div className="rule-list"><div className="rule-header"><span>Automation</span><span>Trigger</span><span>Runs</span><span>Success</span><span>Status</span></div>{rules.map((a,i)=><div className="rule" key={a.name}><span className="rule-name"><i>{a.icon}</i><b>{a.name}</b></span><span>{a.trigger}</span><span>{a.runs}</span><span>{a.success}%</span><button className={`switch ${a.active?'on':''}`} onClick={()=>toggle(i)} aria-label={`Toggle ${a.name}`}><i/></button></div>)}</div><div className="guardrail"><span>☂</span><div><b>Built-in safety guardrails</b><p>STOP/opt-out detection, quiet hours, duplicate prevention, retry limits and human handoff are enabled in the demo logic.</p></div><button onClick={()=>toast('Guardrail policy preview opened')}>View policy</button></div></section>
}

export default function App(){
  const[active,setActive]=useState('overview');const[open,setOpen]=useState(false);const[scroll,setScroll]=useState({progress:0,showTop:false})
  useEffect(()=>{const update=()=>{const max=document.documentElement.scrollHeight-innerHeight;setScroll({progress:max>0?Math.min(100,(scrollY/max)*100):0,showTop:scrollY>420})};update();addEventListener('scroll',update,{passive:true});return()=>removeEventListener('scroll',update)},[])
  useEffect(()=>{scrollTo({top:0,behavior:'smooth'});const observer=new IntersectionObserver(entries=>entries.forEach(entry=>entry.isIntersecting&&entry.target.classList.add('is-visible')),{threshold:.14});const timer=setTimeout(()=>document.querySelectorAll('.scroll-reveal').forEach(el=>observer.observe(el)),30);return()=>{clearTimeout(timer);observer.disconnect()}},[active])
  const page=active==='overview'?<Overview setActive={setActive}/>:active==='inbox'?<Inbox/>:active==='journey'?<Journey/>:<Automations/>
  return <div className="app"><div className="scroll-progress" style={{transform:`scaleX(${scroll.progress/100})`}}/><Sidebar active={active} setActive={setActive} open={open} setOpen={setOpen}/><div className="main"><Topbar setOpen={setOpen}/><div className="content"><div className="page-transition" key={active}>{page}</div></div></div>{open&&<button className="scrim" onClick={()=>setOpen(false)} aria-label="Close navigation overlay"/>}<button className={`back-top ${scroll.showTop?'show':''}`} onClick={()=>scrollTo({top:0,behavior:'smooth'})} aria-label="Back to top">↑<span>Top</span></button><Toaster position="bottom-center" toastOptions={{style:{borderRadius:14,background:'#12231c',color:'#fff'}}}/></div>}
