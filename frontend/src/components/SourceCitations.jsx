import { ChevronDown, FileText } from 'lucide-react'
import { useState } from 'react'
export default function SourceCitations({ sources = [] }) {
  const [open, setOpen] = useState(false)
  if (!sources.length) return null
  return <section className="sources"><button type="button" className="source-toggle" aria-expanded={open} onClick={() => setOpen(!open)}><FileText size={14}/><span>{sources.length} source{sources.length !== 1 ? 's' : ''}</span><ChevronDown size={14} className={open ? 'turn' : ''}/></button>{open && <div className="source-list">{sources.map((source, index) => <article className="source-row" key={source.id || index}><div><strong>{source.title || source.source || 'Official VIT record'}</strong>{source.snippet && <p>{source.snippet}</p>}</div>{typeof source.score === 'number' && <span>{Math.round(source.score * 100)}% relevant</span>}</article>)}</div>}</section>
}
