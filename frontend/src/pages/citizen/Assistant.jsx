import React, { useEffect, useRef, useState } from 'react'
import api, { errMsg } from '../../api'
import { PageHead, useToasts, ToastZone, InlineSpinner } from '../../components/ui'

/* AI FAQ Assistant: TF-IDF + cosine similarity chatbot served by FastAPI */
export default function Assistant() {
  const { toasts, push } = useToasts()
  const [messages, setMessages] = useState([
    { role: 'bot', text: 'Namaste! 👋 I am your Property Tax FAQ assistant. Ask me anything about registration, tax calculation, payments or receipts.' },
  ])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const bodyRef = useRef(null)

  useEffect(() => {
    api.get('/ml/suggestions').then((r) => setSuggestions(r.data.suggestions)).catch(() => {})
  }, [])

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight
  }, [messages, typing])

  const send = async (text) => {
    const q = (text ?? input).trim()
    if (!q || typing) return
    setInput('')
    setMessages((m) => [...m, { role: 'user', text: q }])
    setTyping(true)
    try {
      const { data } = await api.post('/ml/ask', { question: q })
      setTimeout(() => {
        setTyping(false)
        setMessages((m) => [...m, {
          role: 'bot', text: data.answer,
          meta: data.matched_question ? `Matched: “${data.matched_question}” · confidence ${data.confidence}` : 'No confident match',
        }])
      }, 550)
    } catch (e) {
      setTyping(false)
      push(errMsg(e), 'error')
    }
  }

  const clear = () => setMessages([
    { role: 'bot', text: 'Conversation cleared. Ask me anything about property tax! 🧾' },
  ])

  return (
    <>
      <PageHead title="🤖 AI FAQ Assistant"
        subtitle="TF-IDF + cosine similarity over 25 verified FAQ answers — it cannot invent tax policies."
        actions={<button className="btn btn-outline-secondary" onClick={clear}>🗑️ Clear conversation</button>} />

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card p-3">
            <div className="chat-wrap">
              <div className="chat-body" ref={bodyRef}>
                {messages.map((m, i) => (
                  <div key={i} className={`bubble ${m.role === 'user' ? 'bubble-user' : 'bubble-bot'}`}>
                    {m.text}
                    {m.meta && (
                      <div className="small mt-1" style={{ opacity: .7, fontSize: 11.5 }}>
                        🔎 {m.meta}
                      </div>
                    )}
                  </div>
                ))}
                {typing && (
                  <div className="bubble bubble-bot typing" aria-label="Assistant is typing">
                    <span></span><span></span><span></span>
                  </div>
                )}
              </div>
              <form className="d-flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); send() }}>
                <input className="form-control" placeholder="Type your question…"
                  value={input} onChange={(e) => setInput(e.target.value)} />
                <button className="btn btn-primary px-4" disabled={typing || !input.trim()}>
                  {typing ? <InlineSpinner /> : 'Send'}
                </button>
              </form>
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card p-3 mb-3">
            <h6 className="mb-2">💡 Suggested questions</h6>
            {suggestions.map((s) => (
              <button key={s} className="btn btn-outline-secondary btn-sm text-start w-100 mb-1"
                      onClick={() => send(s)}>“{s}”</button>
            ))}
          </div>
          <div className="card p-3">
            <h6 className="mb-2">ℹ️ How it works</h6>
            <ol className="small text-muted mb-0" style={{ lineHeight: 1.8, paddingLeft: 18 }}>
              <li>Your question → TF-IDF vector</li>
              <li>Compared with stored questions</li>
              <li>Cosine similarity picks the best match</li>
              <li>Below 0.25 similarity → fallback response</li>
              <li>Answers are predefined &amp; verified</li>
            </ol>
          </div>
        </div>
      </div>
      <ToastZone toasts={toasts} />
    </>
  )
}
