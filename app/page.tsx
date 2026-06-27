'use client'
import { useState, useRef, useEffect } from 'react'

type Screen = 'landing' | 'input' | 'session' | 'report'
type Message = { role: 'user' | 'assistant'; content: string }
type Concepts = Record<string, number>

function parseAndExtractConcepts(text: string, concepts: Concepts): { clean: string; concepts: Concepts } {
  const updated = { ...concepts }
  const regex = /\[CONCEPT:\s*([^|]+)\s*\|\s*MASTERY:\s*(\d)\]/g
  let match
  while ((match = regex.exec(text)) !== null) {
    updated[match[1].trim()] = parseInt(match[2])
  }
  return { clean: text.replace(regex, '').trim(), concepts: updated }
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>('landing')
  const [tab, setTab] = useState<'paste' | 'topic'>('paste')
  const [pasteVal, setPasteVal] = useState('')
  const [topicVal, setTopicVal] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [concepts, setConcepts] = useState<Concepts>({})
  const [chatInput, setChatInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionContent, setSessionContent] = useState('')
  const [exchanges, setExchanges] = useState(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, loading])

  async function callBackend(msgs: Message[], content: string) {
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: msgs, content }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      const { clean, concepts: updated } = parseAndExtractConcepts(data.text, concepts)
      setConcepts(updated)
      const aiMsg: Message = { role: 'assistant', content: clean }
      setMessages(prev => [...prev, aiMsg])
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Something went wrong. Please try again.' }])
    }
    setLoading(false)
  }

  async function startSession() {
    const content = pasteVal || topicVal
    if (!content.trim()) return
    setSessionContent(content)
    setMessages([])
    setConcepts({})
    setExchanges(0)
    setScreen('session')
    const firstMsg: Message = { role: 'user', content: 'Start the session. Ask your first Socratic question to check my baseline understanding. Keep it short and warm.' }
    await callBackend([firstMsg], content)
  }

  async function sendMessage() {
    if (!chatInput.trim() || loading) return
    const userMsg: Message = { role: 'user', content: chatInput }
    const newMsgs = [...messages, userMsg]
    setMessages(newMsgs)
    setChatInput('')
    setExchanges(e => e + 1)
    await callBackend(newMsgs, sessionContent)
  }

  function endSession() { setScreen('report') }

  const well = Object.values(concepts).filter(m => m >= 2).length
  const total = Object.keys(concepts).length

  return (
    <>
      {/* ── LANDING ── */}
      {screen === 'landing' && (
        <div style={{ background: 'var(--bg)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
          <div style={{ maxWidth: 520, width: '100%', textAlign: 'center' }}>
            <div className="logo" style={{ marginBottom: '2.5rem' }}>under<span>stud</span></div>
            <p style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '.1em', color: 'var(--muted)', marginBottom: '1rem' }}>AI-powered learning</p>
            <h1 className="hero-title" style={{ marginBottom: '1rem' }}>Your tutor that <em>asks</em>,<br/>not tells.</h1>
            <p style={{ color: 'var(--muted)', marginBottom: '2.5rem', lineHeight: 1.7 }}>Paste any lecture notes or topic. Understud teaches it back through Socratic dialogue — questions, hints, and discovery — until you actually get it.</p>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: '1.25rem', textAlign: 'left', marginBottom: '2rem' }}>
              {[
                { role: 'Tutor', text: "Before I explain anything — what's your intuition for why cells need mitochondria at all?", isAi: true },
                { role: 'You', text: 'Something to do with energy?', isAi: false },
                { role: 'Tutor', text: "Right direction. But energy in what form — and why can't the cell just use glucose directly?", isAi: true },
              ].map((m, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, marginBottom: i < 2 ? 10 : 0 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.05em', textTransform: 'uppercase', color: m.isAi ? 'var(--accent)' : 'var(--muted)', minWidth: 54, paddingTop: 2 }}>{m.role}</span>
                  <span style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.6 }}>{m.text}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setScreen('input')} style={{ display: 'block', width: '100%', padding: 14, background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font)' }}>
              Start a session — it&apos;s free
            </button>
            <div style={{ display: 'flex', gap: 12, marginTop: '1.5rem' }}>
              {[
                { icon: '📄', title: 'Any content', desc: 'Paste notes, text, or any topic.' },
                { icon: '🧠', title: 'Socratic method', desc: 'Questions that build understanding.' },
                { icon: '🗺️', title: 'Knowledge map', desc: 'See exactly what you understood.' },
              ].map((f, i) => (
                <div key={i} style={{ flex: 1, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '.875rem', textAlign: 'left' }}>
                  <div style={{ fontSize: 18, marginBottom: 6 }}>{f.icon}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{f.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>{f.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── INPUT ── */}
      {screen === 'input' && (
        <div style={{ background: 'var(--bg)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
            <div className="logo" style={{ fontSize: 20 }}>under<span>stud</span></div>
            <button onClick={() => setScreen('landing')} style={{ fontSize: 13, color: 'var(--muted)', cursor: 'pointer', border: 'none', background: 'none', fontFamily: 'var(--font)' }}>← Back</button>
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '2rem', maxWidth: 560, width: '100%' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 500, marginBottom: '.375rem' }}>What do you want to understand?</h2>
              <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: '1.5rem' }}>Paste your notes or describe any topic — the AI will teach it back through questions.</p>
              <div style={{ display: 'flex', gap: 6, marginBottom: '1.25rem' }}>
                {(['paste', 'topic'] as const).map(t => (
                  <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 7, border: `1px solid ${tab === t ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer', background: tab === t ? 'var(--accent-bg)' : 'transparent', color: tab === t ? 'var(--accent)' : 'var(--muted)', fontFamily: 'var(--font)' }}>
                    {t === 'paste' ? 'Paste notes' : 'Type a topic'}
                  </button>
                ))}
              </div>
              {tab === 'paste' ? (
                <textarea value={pasteVal} onChange={e => setPasteVal(e.target.value)} placeholder="Paste your lecture notes, textbook section, or any content you want to study..." style={{ width: '100%', minHeight: 180, padding: 12, border: '1px solid var(--border)', borderRadius: 10, fontFamily: 'var(--font)', fontSize: 14, color: 'var(--text)', background: 'var(--bg)', resize: 'vertical', outline: 'none', lineHeight: 1.6, marginBottom: 8 }} />
              ) : (
                <textarea value={topicVal} onChange={e => setTopicVal(e.target.value)} placeholder="e.g. 'The causes of World War 1' or 'How does DNS work?' or 'The Krebs cycle'" style={{ width: '100%', minHeight: 100, padding: 12, border: '1px solid var(--border)', borderRadius: 10, fontFamily: 'var(--font)', fontSize: 14, color: 'var(--text)', background: 'var(--bg)', resize: 'vertical', outline: 'none', lineHeight: 1.6, marginBottom: 8 }} />
              )}
              <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: '1.25rem' }}>The AI will immediately start asking questions to build your understanding.</p>
              <button onClick={startSession} style={{ width: '100%', padding: 13, background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font)' }}>
                Start learning ↗
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── SESSION ── */}
      {screen === 'session' && (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '.875rem 1.5rem', background: 'var(--surface)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{(sessionContent.slice(0, 50) + (sessionContent.length > 50 ? '…' : ''))}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{exchanges} exchange{exchanges !== 1 ? 's' : ''}</div>
            </div>
            <button onClick={endSession} style={{ fontSize: 13, color: 'var(--coral)', border: '1px solid var(--coral-bg)', background: 'var(--coral-bg)', borderRadius: 8, padding: '5px 12px', cursor: 'pointer', fontFamily: 'var(--font)', fontWeight: 500 }}>
              End &amp; see report →
            </button>
          </div>
          <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
            {/* Sidebar */}
            <div style={{ width: 220, borderRight: '1px solid var(--border)', background: 'var(--surface)', padding: '1rem', overflowY: 'auto', flexShrink: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--muted)', marginBottom: '.5rem' }}>Studying</div>
              <div style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.6, background: 'var(--bg)', borderRadius: 8, padding: 10, border: '1px solid var(--border)', maxHeight: 120, overflowY: 'auto', marginBottom: '1rem' }}>{sessionContent.slice(0, 200)}{sessionContent.length > 200 ? '…' : ''}</div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--muted)', marginBottom: '.5rem' }}>Concepts tracked</div>
              {Object.keys(concepts).length === 0
                ? <span style={{ fontSize: 12, color: 'var(--muted)', fontStyle: 'italic' }}>Appear as you go...</span>
                : Object.entries(concepts).map(([name, mastery]) => (
                  <div key={name} className={`mastery-${mastery}`} style={{ fontSize: 12, borderRadius: 6, padding: '5px 8px', marginBottom: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{name}</span>
                    <div style={{ display: 'flex', gap: 2 }}>
                      {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', opacity: i < mastery ? 1 : 0.2 }} />)}
                    </div>
                  </div>
                ))
              }
            </div>
            {/* Chat */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {messages.filter(m => !(m.role === 'user' && m.content.includes('Start the session'))).map((m, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexDirection: m.role === 'user' ? 'row-reverse' : 'row', alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
                    <div className={m.role === 'assistant' ? 'ai-avatar' : 'user-avatar'}>{m.role === 'assistant' ? 'U' : 'Me'}</div>
                    <div className={m.role === 'assistant' ? 'ai-bubble' : 'user-bubble'} style={{ maxWidth: 480 }}>{m.content}</div>
                  </div>
                ))}
                {loading && (
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <div className="ai-avatar">U</div>
                    <div className="ai-bubble">
                      <div style={{ display: 'flex', gap: 4, padding: '2px 0' }}>
                        <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <textarea
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                  placeholder="Type your answer..."
                  rows={1}
                  style={{ flex: 1, padding: '10px 14px', border: '1px solid var(--border)', borderRadius: 10, fontFamily: 'var(--font)', fontSize: 14, color: 'var(--text)', background: 'var(--bg)', outline: 'none', resize: 'none', lineHeight: 1.5 }}
                />
                <button onClick={sendMessage} disabled={loading} style={{ padding: '10px 18px', background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 500, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1, fontFamily: 'var(--font)', whiteSpace: 'nowrap' }}>
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── REPORT ── */}
      {screen === 'report' && (
        <div style={{ background: 'var(--bg)', minHeight: '100vh', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '2rem' }}>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '2rem', maxWidth: 540, width: '100%' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--teal)', background: 'var(--teal-bg)', borderRadius: 999, padding: '4px 12px', marginBottom: '1rem' }}>✓ Session complete</div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 500, marginBottom: '.375rem' }}>Your knowledge map</h2>
            <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: '1.5rem' }}>
              {total > 0 ? `You understood ${well} of ${total} concept${total !== 1 ? 's' : ''} well. ${total - well > 0 ? 'Review the shaky ones to solidify your knowledge.' : 'Great session!'}` : 'Keep sessions going longer to build your concept map.'}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: '1.5rem' }}>
              {[{ val: exchanges, lbl: 'exchanges' }, { val: total, lbl: 'concepts tracked' }].map((s, i) => (
                <div key={i} style={{ background: 'var(--bg)', borderRadius: 10, padding: 12 }}>
                  <div style={{ fontSize: 24, fontWeight: 600 }}>{s.val}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{s.lbl}</div>
                </div>
              ))}
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--muted)', marginBottom: '.75rem' }}>Concept breakdown</div>
              {total === 0
                ? <p style={{ fontSize: 13, color: 'var(--muted)', fontStyle: 'italic' }}>Keep the session going longer to build a concept map.</p>
                : [...Object.entries(concepts)].sort((a, b) => a[1] - b[1]).map(([name, mastery]) => (
                  <div key={name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 14 }}>{name}</span>
                    <div style={{ display: 'flex', gap: 3 }}>
                      {[0,1,2].map(i => {
                        const colors = ['var(--coral)', 'var(--amber)', 'var(--teal)', '#3B6D11']
                        return <div key={i} style={{ width: 18, height: 6, borderRadius: 3, background: i < mastery ? colors[mastery] : 'var(--border)' }} />
                      })}
                    </div>
                  </div>
                ))
              }
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => { setScreen('input'); setPasteVal(''); setTopicVal('') }} style={{ flex: 1, padding: 12, background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font)' }}>New session</button>
              <button onClick={() => setScreen('landing')} style={{ flex: 1, padding: 12, background: 'transparent', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 14, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font)' }}>Back to home</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
