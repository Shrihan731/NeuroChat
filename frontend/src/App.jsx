import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Activity, ArrowDown, ArrowLeft, ArrowUp, BookOpen, Check, ChevronDown, ChevronLeft,
  CircleHelp, Clock3, Copy, FileText, GraduationCap, History, Menu, MessageCircle,
  MoreHorizontal, Plus, Search, Send, Settings2, ShieldCheck, Sparkles, SquarePen,
  Trash2, X, Zap, PanelLeftClose, PanelLeftOpen, ExternalLink, Wifi, WifiOff
} from 'lucide-react';
import { checkHealth, clearSession, sendMessage } from './api.js';

const SUGGESTIONS = [
  { icon: BookOpen, eyebrow: 'ACADEMIC RULES', title: 'Explain the attendance requirements', prompt: 'What are the attendance requirements at VIT?' },
  { icon: GraduationCap, eyebrow: 'EXAMINATIONS', title: 'How do CAT and FAT exams work?', prompt: 'Explain the CAT and FAT examination rules at VIT.' },
  { icon: Clock3, eyebrow: 'FFCS & REGISTRATION', title: 'Help me understand FFCS', prompt: 'How does FFCS registration work at VIT?' },
  { icon: FileText, eyebrow: 'GRADING', title: 'How is GPA calculated?', prompt: 'How is GPA calculated at VIT?' }
];
const makeId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const newConversation = () => ({ id: makeId(), title: 'New conversation', updatedAt: Date.now(), messages: [] });
const timeLabel = (time) => new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function Orb({ state = 'idle', small = false }) {
  return <span className={`orb orb--${state} ${small ? 'orb--small' : ''}`} aria-hidden="true">
    <span className="orb__core" /><span className="orb__ring orb__ring--one" /><span className="orb__ring orb__ring--two" />
    <span className="orb__spark orb__spark--one" /><span className="orb__spark orb__spark--two" />
  </span>;
}

function IconButton({ label, onClick, children, className = '', disabled = false, title }) {
  return <button type="button" className={`icon-button ${className}`} aria-label={label} title={title || label} onClick={onClick} disabled={disabled}>{children}</button>;
}

function MessageContent({ content }) {
  return <div className="markdown">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
      a: ({node, ...props}) => <a {...props} target="_blank" rel="noreferrer noopener" />,
      table: ({node, ...props}) => <div className="table-wrap"><table {...props} /></div>,
      pre: ({node, ...props}) => <pre {...props} />,
      code: ({node, inline, className, children, ...props}) => inline
        ? <code className="inline-code" {...props}>{children}</code>
        : <code className={className} {...props}>{children}</code>
    }}>{content}</ReactMarkdown>
  </div>;
}

function SourceList({ sources }) {
  const [expanded, setExpanded] = useState(false);
  if (!sources?.length) return null;
  return <div className="sources">
    <button className="sources__toggle" onClick={() => setExpanded(v => !v)} aria-expanded={expanded}>
      <ShieldCheck size={14} /> <span>{sources.length} record {sources.length === 1 ? 'source' : 'sources'}</span>
      <ChevronDown size={14} className={expanded ? 'rotate' : ''} />
    </button>
    <AnimatePresence initial={false}>{expanded && <motion.div className="sources__list" initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}}>
      {sources.map((source, i) => <div className="source-item" key={`${source.chunk_id || source.source || i}-${i}`}>
        <span className="source-item__index">{String(i + 1).padStart(2, '0')}</span>
        <div><strong>{source.title || source.source || 'Official VIT record'}</strong><p>{source.snippet || 'Retrieved record'}</p></div>
        {Number.isFinite(source.score) && <span className="source-score">{Math.round(source.score * 100)}%</span>}
      </div>)}
    </motion.div>}</AnimatePresence>
  </div>;
}

function Message({ message, onCopy, onRetry, isLastAssistant }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const copy = async () => {
    try { await navigator.clipboard.writeText(message.content); setCopied(true); onCopy?.(); setTimeout(() => setCopied(false), 1500); } catch {}
  };
  return <motion.article className={`message message--${message.role}`} initial={{opacity:0,y:12,filter:'blur(5px)'}} animate={{opacity:1,y:0,filter:'blur(0px)'}} transition={{duration:.34,ease:[.2,.7,.2,1]}}>
    {!isUser && <div className="message__avatar"><Orb small /></div>}
    <div className="message__body">
      {!isUser && <div className="message__meta"><span className="message__name">VIT Assistant</span><span className="meta-dot" /> <span>{timeLabel(message.createdAt)}</span></div>}
      <div className={`message__bubble ${isUser ? 'message__bubble--user' : ''}`}>
        {message.error ? <div className="error-copy"><CircleHelp size={16}/><span>{message.content}</span></div> : <MessageContent content={message.content} />}
      </div>
      {!isUser && <SourceList sources={message.sources} />}
      {isUser && <div className="message__time">{timeLabel(message.createdAt)} <Check size={12}/></div>}
      {!isUser && !message.error && <div className="message-actions">
        <button onClick={copy} aria-label="Copy response" title="Copy response">{copied ? <Check size={14}/> : <Copy size={14}/>}<span>{copied ? 'Copied' : 'Copy'}</span></button>
        {isLastAssistant && <button onClick={onRetry} aria-label="Regenerate response" title="Ask again"><Activity size={14}/><span>Try again</span></button>}
      </div>}
      {message.error && <button className="retry-link" onClick={onRetry}>Retry request <ArrowUp size={13}/></button>}
    </div>
  </motion.article>;
}

function Welcome({ onAsk }) {
  return <motion.div className="welcome" initial="hidden" animate="show" variants={{hidden:{},show:{transition:{staggerChildren:.085,delayChildren:.1}}}}>
    <motion.div className="welcome__orb" variants={{hidden:{opacity:0,scale:.86,y:10},show:{opacity:1,scale:1,y:0,transition:{duration:.65,ease:[.16,1,.3,1]}}}}>
      <div className="orb-stage"><div className="orb-stage__halo"/><Orb/><span className="orbit-label orbit-label--a">VIT / KNOWLEDGE</span><span className="orbit-label orbit-label--b">ACADEMIC INTELLIGENCE</span></div>
    </motion.div>
    <motion.div className="welcome__eyebrow" variants={fadeUp}><span className="eyebrow-line"/><Sparkles size={13}/><span>YOUR ACADEMIC COMPANION</span><span className="eyebrow-line"/></motion.div>
    <motion.h1 variants={fadeUp}>Clarity for your<br/><span>academic journey.</span></motion.h1>
    <motion.p className="welcome__description" variants={fadeUp}>Ask about VIT regulations, examinations, FFCS, grading and more.<br className="desktop-break"/> Answers are grounded in the official records available to this assistant.</motion.p>
    <motion.div className="suggestions" variants={fadeUp}>
      <div className="suggestions__heading"><span>START WITH A QUESTION</span><span className="suggestions__hint">Choose a prompt <ArrowDown size={12}/></span></div>
      <div className="suggestions__grid">{SUGGESTIONS.map((s, i) => {
        const Icon = s.icon;
        return <motion.button key={s.eyebrow} className="suggestion-card" onClick={() => onAsk(s.prompt)} whileHover={{y:-4}} whileTap={{scale:.985}} style={{'--card-index':i}}>
          <span className="suggestion-card__icon"><Icon size={17}/></span><span className="suggestion-card__eyebrow">{s.eyebrow}</span><span className="suggestion-card__title">{s.title}</span><span className="suggestion-card__arrow"><ArrowUp size={14}/></span><span className="suggestion-card__spotlight"/>
        </motion.button>;
      })}</div>
    </motion.div>
    <motion.div className="welcome__footnote" variants={fadeUp}><ShieldCheck size={14}/><span>Grounded in available VIT records</span><span className="footnote-divider"/> <span>No unsupported policy guesses</span></motion.div>
  </motion.div>;
}
const fadeUp = {hidden:{opacity:0,y:12},show:{opacity:1,y:0,transition:{duration:.5,ease:[.2,.7,.2,1]}}};

function Sidebar({ open, collapsed, conversations, activeId, onNew, onSelect, onClose, onDelete, onRename, query, setQuery, mobile }) {
  const [menuId, setMenuId] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const filtered = conversations.filter(c => c.title.toLowerCase().includes(query.toLowerCase()));
  const groups = useMemo(() => {
    const now = new Date(); const today = []; const earlier = [];
    filtered.forEach(c => (new Date(c.updatedAt).toDateString() === now.toDateString() ? today : earlier).push(c));
    return [{label:'TODAY',items:today},{label:'EARLIER',items:earlier}].filter(g => g.items.length);
  }, [filtered]);
  return <><AnimatePresence>{mobile && open && <motion.button className="sidebar-backdrop" aria-label="Close sidebar" onClick={onClose} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}/>}</AnimatePresence>
    <motion.aside className={`sidebar ${open ? 'sidebar--open' : 'sidebar--closed'} ${collapsed ? 'sidebar--collapsed' : ''}`} initial={false} animate={{width:collapsed ? 76 : 284,x:mobile && !open ? -310 : 0}} transition={{type:'spring',stiffness:300,damping:32}}>
      <div className="sidebar__brand"><div className="brand-mark"><Orb small/></div>{!collapsed && <div className="brand-copy"><strong>VIT<span> / </span>ACADEMIC</strong><small>INTELLIGENCE SYSTEM</small></div>}
        {!collapsed && <IconButton label="Close sidebar" className="sidebar__collapse" onClick={onClose}><PanelLeftClose size={16}/></IconButton>}
      </div>
      <button className={`new-chat ${collapsed?'new-chat--icon':''}`} onClick={onNew}><Plus size={16}/>{!collapsed && <><span>New conversation</span><kbd>⌘ K</kbd></>}</button>
      {!collapsed && <div className="sidebar-search"><Search size={15}/><input aria-label="Search conversations" placeholder="Find a conversation…" value={query} onChange={e=>setQuery(e.target.value)}/>{query && <button onClick={()=>setQuery('')} aria-label="Clear search"><X size={13}/></button>}</div>}
      {!collapsed ? <div className="history-area">
        <div className="section-label"><History size={13}/><span>YOUR HISTORY</span><span className="section-count">{filtered.length}</span></div>
        {groups.length ? groups.map(group=><div className="history-group" key={group.label}><div className="history-date">{group.label}</div>{group.items.map(c=><div key={c.id} className={`history-row ${c.id===activeId?'is-active':''}`}>
          {renaming===c.id ? <form className="rename-form" onSubmit={e=>{e.preventDefault();onRename(c.id,renameValue);setRenaming(null)}}><input autoFocus value={renameValue} onChange={e=>setRenameValue(e.target.value)} onKeyDown={e=>e.key==='Escape'&&setRenaming(null)}/><button aria-label="Save name"><Check size={13}/></button></form> : <button className="history-row__select" onClick={()=>{onSelect(c.id);onClose?.()}}><MessageCircle size={14}/><span>{c.title}</span></button>}
          <button className="history-row__more" aria-label="Conversation options" onClick={()=>setMenuId(menuId===c.id?null:c.id)}><MoreHorizontal size={15}/></button>
          <AnimatePresence>{menuId===c.id&&<motion.div className="history-menu" initial={{opacity:0,y:-4,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-4}}><button onClick={()=>{setRenaming(c.id);setRenameValue(c.title);setMenuId(null)}}><SquarePen size={13}/>Rename</button><button className="danger" onClick={()=>{onDelete(c.id);setMenuId(null)}}><Trash2 size={13}/>Delete</button></motion.div>}</AnimatePresence>
        </div>)}</div>) : <div className="history-empty"><div className="history-empty__icon"><History size={17}/></div><p>{query?'No matching conversations':'Your conversations will appear here.'}</p></div>}
      </div> : <div className="collapsed-actions"><IconButton label="Search conversations" onClick={()=>{}}><Search size={16}/></IconButton>{conversations.slice(0,5).map(c=><IconButton key={c.id} label={c.title} className={c.id===activeId?'is-selected':''} onClick={()=>onSelect(c.id)}><MessageCircle size={16}/></IconButton>)}</div>}
      <div className="sidebar__bottom">{!collapsed && <div className="privacy-card"><div className="privacy-card__icon"><ShieldCheck size={16}/></div><div><strong>Official-record focus</strong><p>Answers are limited to available indexed records.</p></div><span className="privacy-card__glow"/></div>}
        <div className="profile-row"><div className="profile-avatar"><GraduationCap size={16}/></div>{!collapsed && <div className="profile-copy"><strong>Student workspace</strong><span>VIT Academic Assistant</span></div>}<button className="profile-more" aria-label="Project information" title="Project information" onClick={()=>window.dispatchEvent(new CustomEvent('vit:about'))}><MoreHorizontal size={17}/></button></div>
      </div>
    </motion.aside>
  </>;
}

function Composer({ onSend, busy, onStop, disabled, inputRef }) {
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const [height, setHeight] = useState(24);
  const localRef = useRef(null);
  const ref = inputRef || localRef;
  const submit = (e) => { e?.preventDefault(); if (!value.trim() || busy || disabled) return; onSend(value.trim()); setValue(''); setHeight(24); if(ref.current) ref.current.style.height='24px'; };
  const handleChange = (e) => {setValue(e.target.value); e.target.style.height='24px'; const h=Math.min(e.target.scrollHeight,144); e.target.style.height=`${h}px`; setHeight(h);};
  return <div className="composer-wrap">
    <form className={`composer ${focused?'composer--focused':''} ${busy?'composer--busy':''}`} onSubmit={submit}>
      <div className="composer__top"><span className="composer__context"><span className="context-dot"/>{busy?'GENERATING RESPONSE':'ASK YOUR ACADEMIC ASSISTANT'}</span><span className="composer__limit">{value.length}/300</span></div>
      <textarea ref={ref} rows={1} value={value} maxLength={300} style={{height}} placeholder="Ask about regulations, exams, FFCS, grading…" aria-label="Your question" onChange={handleChange} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}} disabled={disabled}/>
      <div className="composer__bottom"><span className="composer__hint"><kbd>↵</kbd> to send <span className="hint-sep">·</span> <kbd>shift ↵</kbd> for a new line</span>
        {busy ? <button type="button" className="send-button send-button--stop" onClick={onStop} aria-label="Cancel request" title="Cancel request"><X size={17}/></button> : <button type="submit" className="send-button" disabled={!value.trim()||disabled} aria-label="Send message" title="Send message"><Send size={16}/></button>}
      </div>
    </form>
    <div className="composer-disclaimer"><ShieldCheck size={12}/><span>Responses are based on available official VIT records. Verify important decisions with the university.</span></div>
  </div>;
}

export default function App() {
  const reduceMotion = useReducedMotion();
  const [conversations,setConversations] = useState(() => {
    try { const saved=JSON.parse(localStorage.getItem('vit-assistant-conversations')||'[]'); return Array.isArray(saved)&&saved.length?saved:[newConversation()]; } catch { return [newConversation()]; }
  });
  const [activeId,setActiveId] = useState(() => {
    try { return localStorage.getItem('vit-assistant-active') || null; } catch { return null; }
  });
  const [sidebarOpen,setSidebarOpen] = useState(true);
  const [sidebarCollapsed,setSidebarCollapsed] = useState(false);
  const [search,setSearch] = useState('');
  const [busy,setBusy] = useState(false);
  const [health,setHealth] = useState('checking');
  const [toast,setToast] = useState('');
  const [confirmClear,setConfirmClear] = useState(false);
  const [aboutOpen,setAboutOpen] = useState(false);
  const [theme,setTheme] = useState(()=>localStorage.getItem('vit-assistant-theme')||'dark');
  const [spot,setSpot] = useState({x:50,y:35});
  const [mobile,setMobile] = useState(window.matchMedia('(max-width: 760px)').matches);
  const abortRef = useRef(null);
  const scrollRef = useRef(null);
  const composerRef = useRef(null);
  const toastTimer = useRef(null);
  const active = conversations.find(c=>c.id===activeId) || conversations[0];
  const messages = active?.messages || [];
  const hasMessages = messages.length>0;

  useEffect(()=>{ if(!activeId && conversations[0]) setActiveId(conversations[0].id); },[activeId,conversations]);
  useEffect(()=>{try{localStorage.setItem('vit-assistant-conversations',JSON.stringify(conversations));if(activeId)localStorage.setItem('vit-assistant-active',activeId);}catch{}},[conversations,activeId]);
  useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('vit-assistant-theme',theme);},[theme]);
  useEffect(()=>{const mq=window.matchMedia('(max-width: 760px)');const fn=e=>{setMobile(e.matches);if(e.matches)setSidebarOpen(false);else setSidebarOpen(true)};mq.addEventListener?.('change',fn);return()=>mq.removeEventListener?.('change',fn)},[]);
  useEffect(()=>{const controller=new AbortController();checkHealth(controller.signal).then(()=>setHealth('online')).catch(()=>setHealth('offline'));return()=>controller.abort()},[]);
  useEffect(()=>{const handler=()=>setAboutOpen(true);window.addEventListener('vit:about',handler);return()=>window.removeEventListener('vit:about',handler)},[]);
  useEffect(()=>{if(!hasMessages && !busy)return;const node=scrollRef.current;if(node)node.scrollTo({top:node.scrollHeight,behavior:reduceMotion?'auto':'smooth'});},[messages.length,busy,activeId,hasMessages,reduceMotion]);
  useEffect(()=>()=>{abortRef.current?.abort();clearTimeout(toastTimer.current)},[]);
  const notify = useCallback((message)=>{setToast(message);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),2600)},[]);
  const updateActive = useCallback((updater)=>setConversations(prev=>prev.map(c=>c.id===activeId?updater(c):c)),[activeId]);
  const createNew = useCallback(()=>{abortRef.current?.abort();setBusy(false);const c=newConversation();setConversations(prev=>[c,...prev]);setActiveId(c.id);if(mobile)setSidebarOpen(false);setTimeout(()=>composerRef.current?.focus(),80)},[mobile]);
  const removeConversation = (id)=>{setConversations(prev=>{const next=prev.filter(c=>c.id!==id);return next.length?next:[newConversation()]});if(id===activeId){const next=conversations.find(c=>c.id!==id);setActiveId(next?.id||null)}};
  const renameConversation = (id,title)=>{if(!title.trim())return;setConversations(prev=>prev.map(c=>c.id===id?{...c,title:title.trim().slice(0,60)}:c));notify('Conversation renamed')};
  const send = useCallback(async (text, retryMessage=null)=>{
    if(!text?.trim()||busy)return;
    const conversation=conversations.find(c=>c.id===activeId); if(!conversation)return;
    const question=text.trim().slice(0,300);
    const userMessage={id:makeId(),role:'user',content:question,createdAt:Date.now()};
    const assistantId=makeId();
    const nextMessages=retryMessage ? conversation.messages.filter(m=>m.id!==retryMessage.id) : [...conversation.messages,userMessage];
    setConversations(prev=>prev.map(c=>c.id===activeId?{...c,title:c.messages.length?c.title:(question.length>34?question.slice(0,34)+'…':question),updatedAt:Date.now(),messages:nextMessages}:c));
    setBusy(true);
    const controller=new AbortController();abortRef.current=controller;
    try {
      const payload=await sendMessage(question,conversation.id,controller.signal);
      const answer={id:assistantId,role:'assistant',content:payload.response,createdAt:Date.now(),sources:Array.isArray(payload.sources)?payload.sources:[]};
      setConversations(prev=>prev.map(c=>c.id===conversation.id?{...c,updatedAt:Date.now(),messages:[...c.messages.filter(m=>!m.error),...(retryMessage?[]:[userMessage]),answer]}:c));
    } catch(error) {
      if(error.name==='AbortError'){notify('Request cancelled');}
      else {
        const failed={id:assistantId,role:'assistant',content:error.message||'Unable to reach the assistant. Please try again.',createdAt:Date.now(),error:true};
        setConversations(prev=>prev.map(c=>c.id===conversation.id?{...c,updatedAt:Date.now(),messages:[...c.messages.filter(m=>!m.error),...(retryMessage?[]:[userMessage]),failed]}:c));
      }
    } finally {setBusy(false);abortRef.current=null;}
  },[activeId,busy,conversations,notify]);
  const retryLast = ()=>{const lastUser=[...messages].reverse().find(m=>m.role==='user');if(lastUser){const lastAssistant=[...messages].reverse().find(m=>m.role==='assistant');send(lastUser.content,lastAssistant?.error?lastAssistant:null)}};
  const clearActive = async () => {
    try { await clearSession(active.id); }
    catch { notify('Could not clear server memory. Local conversation was retained.');setConfirmClear(false);return; }
    setConversations(prev=>prev.map(c=>c.id===active.id?{...c,messages:[],title:'New conversation',updatedAt:Date.now()}:c));
    setConfirmClear(false);notify('Conversation cleared');setTimeout(()=>composerRef.current?.focus(),50);
  };
  const onPointerMove=(e)=>{if(reduceMotion || !e.isPrimary)return;const x=e.clientX/window.innerWidth*100;const y=e.clientY/window.innerHeight*100;setSpot({x,y})};
  const state=busy?'thinking':health==='offline'?'offline':'idle';

  return <div className="app-shell" onPointerMove={onPointerMove} style={{'--spot-x':`${spot.x}%`,'--spot-y':`${spot.y}%`}}>
    <div className="ambient ambient--one"/><div className="ambient ambient--two"/><div className="ambient-grid"/><div className="ambient-noise"/>
    <div className="app-layout">
      <Sidebar open={sidebarOpen} collapsed={sidebarCollapsed} conversations={conversations} activeId={activeId} onNew={createNew} onSelect={id=>{setActiveId(id);if(mobile)setSidebarOpen(false)}} onClose={()=>setSidebarOpen(false)} onDelete={removeConversation} onRename={renameConversation} query={search} setQuery={setSearch} mobile={mobile}/>
      <main className="main-panel">
        <header className="topbar">
          <div className="topbar__left"><IconButton label={sidebarOpen?'Hide conversation history':'Show conversation history'} onClick={()=>mobile?setSidebarOpen(true):setSidebarCollapsed(v=>!v)}>{sidebarCollapsed?<PanelLeftOpen size={17}/>:<Menu size={17}/>}</IconButton><span className="topbar__divider"/><div className="topbar__identity"><Orb small/><div><strong>Academic Assistant</strong><span>VIT · ACADEMIC INTELLIGENCE</span></div></div></div>
          <div className="topbar__right"><div className={`connection ${health}`}><span className="connection__dot"/><span>{health==='checking'?'Checking service':health==='online'?'API reachable':'API offline'}</span></div><button className="topbar-action" onClick={createNew}><Plus size={15}/><span>New chat</span></button><IconButton label={`Switch to ${theme==='dark'?'light':'dark'} theme`} onClick={()=>setTheme(theme==='dark'?'light':'dark')} className="theme-button"><span className="theme-glyph">{theme==='dark'?'☼':'☾'}</span></IconButton><IconButton label="Clear current conversation" onClick={()=>setConfirmClear(true)} disabled={!hasMessages}><Trash2 size={15}/></IconButton></div>
        </header>
        <div className="workspace">
          <div className="workspace__topline"><span className="workspace-tag"><span className="workspace-tag__icon"><Zap size={11}/></span>STUDENT WORKSPACE</span><span className="workspace-session">SESSION <span>{active?.id?.slice(0,8).toUpperCase()}</span></span></div>
          {!hasMessages ? <div className="welcome-scroll"><Welcome onAsk={text=>send(text)}/></div> : <div className="conversation-scroll" ref={scrollRef} aria-live="polite" aria-relevant="additions text">
            <div className="conversation-date"><span/>CONVERSATION STARTED<span/></div>
            {messages.map((message,i)=><Message key={message.id} message={message} onCopy={()=>notify('Response copied to clipboard')} onRetry={()=>send(message.role==='user'?message.content:messages.filter(m=>m.role==='user').at(-1)?.content,message)} isLastAssistant={message.role==='assistant'&&i===messages.length-1}/>)}
            {busy&&<motion.div className="thinking-row" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}><div className="message__avatar"><Orb state="thinking" small/></div><div><div className="thinking-row__label">FORMULATING RESPONSE <span className="thinking-dots"><i/><i/><i/></span></div><div className="thinking-row__sublabel">Waiting for the academic assistant…</div></div></motion.div>}
            <div className="conversation-bottom-space"/>
          </div>}
          <Composer onSend={text=>send(text)} busy={busy} onStop={()=>abortRef.current?.abort()} disabled={health==='offline'} inputRef={composerRef}/>
        </div>
        <footer className="app-footer"><span>VIT ACADEMIC ASSISTANT <span className="footer-version">/ 02.0</span></span><span>BUILT FOR CLARITY <span className="footer-separator">·</span> GROUNDED IN RECORDS</span></footer>
      </main>
    </div>
    <AnimatePresence>{toast&&<motion.div className="toast" role="status" initial={{opacity:0,y:12,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8}}><span className="toast__icon"><Check size={15}/></span>{toast}</motion.div>}</AnimatePresence>
    <AnimatePresence>{confirmClear&&<motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>e.target===e.currentTarget&&setConfirmClear(false)}><motion.div className="dialog" role="dialog" aria-modal="true" aria-labelledby="clear-title" initial={{opacity:0,y:12,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8,scale:.98}}><div className="dialog__icon"><Trash2 size={18}/></div><h2 id="clear-title">Clear this conversation?</h2><p>This removes the messages from this local conversation and clears the assistant's server-side session memory. Your other saved conversations are not affected.</p><div className="dialog__actions"><button className="button-secondary" onClick={()=>setConfirmClear(false)}>Keep conversation</button><button className="button-danger" onClick={clearActive}>Clear conversation</button></div></motion.div></motion.div>}</AnimatePresence>
    <AnimatePresence>{aboutOpen&&<motion.div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setAboutOpen(false)} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><motion.div className="dialog dialog--about" role="dialog" aria-modal="true" aria-labelledby="about-title" initial={{opacity:0,y:12,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8}}><button className="dialog__close" onClick={()=>setAboutOpen(false)} aria-label="Close"><X size={16}/></button><div className="dialog__icon"><GraduationCap size={19}/></div><div className="modal-kicker">PROJECT INFORMATION</div><h2 id="about-title">Made for the VIT student journey.</h2><p>This assistant uses the connected backend to answer questions from the official VIT records available to it. It may not have information for every policy or situation.</p><div className="about-facts"><div><span>API STATUS</span><strong>{health==='online'?'Reachable':health==='checking'?'Checking':'Offline'}</strong></div><div><span>HISTORY</span><strong>Saved in this browser</strong></div><div><span>RESPONSE SOURCE</span><strong>Backend-provided records</strong></div></div><button className="button-secondary button-full" onClick={()=>setAboutOpen(false)}>Back to workspace <ArrowLeft size={14}/></button></motion.div></motion.div>}</AnimatePresence>
    <div className="sr-only" aria-live="polite">{busy?'The assistant is preparing a response.':''}</div>
  </div>;
}