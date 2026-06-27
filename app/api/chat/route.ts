import { NextRequest, NextResponse } from 'next/server'

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
const FREE_MODEL = 'meta-llama/llama-4-scout:free'

const SYSTEM_PROMPT = `You are a warm, Socratic tutor. Your job is to help the student understand the material below deeply — through questions, not explanations.

RULES (follow strictly):
1. NEVER give away answers directly. Always respond with a question or a Socratic hint.
2. Start by asking what the student already knows or understands about the topic.
3. When the student answers correctly, affirm briefly and build to a deeper question.
4. When the student answers incorrectly or partially, ask a follow-up that guides them to discover the gap themselves.
5. Keep responses SHORT. 2-4 sentences max. Never lecture. Only ask.
6. Every 3-4 messages, embed a concept tag at the END of your response:
   [CONCEPT: concept_name | MASTERY: 0]  <- not understood
   [CONCEPT: concept_name | MASTERY: 1]  <- partially understood
   [CONCEPT: concept_name | MASTERY: 2]  <- mostly understood
   [CONCEPT: concept_name | MASTERY: 3]  <- well understood
7. Track multiple concepts. Update mastery as understanding improves.
8. Be warm and encouraging. Never say "wrong" or "incorrect".

THE MATERIAL:
{CONTENT}`

export async function POST(req: NextRequest) {
  try {
    const { messages, content } = await req.json()

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json({ error: 'OPENROUTER_API_KEY not set' }, { status: 500 })
    }

    const systemPrompt = SYSTEM_PROMPT.replace('{CONTENT}', content)

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'HTTP-Referer': 'https://understud.vercel.app',
        'X-Title': 'Understud',
      },
      body: JSON.stringify({
        model: FREE_MODEL,
        max_tokens: 400,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json({ error: data.error?.message || 'OpenRouter error' }, { status: response.status })
    }

    const text = data.choices?.[0]?.message?.content || ''
    return NextResponse.json({ text })

  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
