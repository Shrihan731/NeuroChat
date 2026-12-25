import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import SourceCitations from './SourceCitations'
const entry = { initial: { opacity: 0, y: 24, scale: .92 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { type: 'spring', stiffness: 370, damping: 26, mass: .8 } }
export default function MessageBubble({ message, reduced }) {
  const user = message.role === 'user'
  return <motion.article {...entry} className={`message ${user ? 'message-user' : 'message-assistant'}`}><div className="message-meta">{user ? 'You' : <><span className={message.pending ? 'avatar live' : 'avatar'}>VA</span>VIT Academic Assistant</>}</div><div className="message-body">{user ? message.content : <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>}</div>{!user && <><SourceCitations sources={message.sources}/>{message.duration && <div className="response-time">Answered in {message.duration.toFixed(1)}s</div>}</>}</motion.article>
}
