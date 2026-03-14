const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY

const GEMINI_EMBED_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2-preview:embedContent'
const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions'
const GROQ_MODEL = 'openai/gpt-oss-120b'

export async function generateEmbedding(text: string): Promise<number[]> {
  const res = await fetch(`${GEMINI_EMBED_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: { parts: [{ text }] },
      outputDimensionality: 768,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Gemini embedding failed: ${err}`)
  }

  const data = await res.json()
  return data.embedding.values
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  return Promise.all(texts.map((t) => generateEmbedding(t)))
}

export async function chatCompletion(
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[]
): Promise<string> {
  const res = await fetch(GROQ_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 2048,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Groq chat failed: ${err}`)
  }

  const data = await res.json()
  return data.choices[0].message.content
}

export async function summarizeUrl(
  url: string,
  content: string,
  collectionNames: string[] = []
): Promise<{ title: string; description: string; summary: string; tags: string[]; collection: string }> {
  const collectionsHint = collectionNames.length > 0
    ? `\n- "collection": pick the best matching collection from this list: ${JSON.stringify(collectionNames)}. If none fit, use ""`
    : `\n- "collection": ""`

  const prompt = `Analyze this web page content and return a JSON object with:
- "title": a concise title
- "description": a 1-2 sentence description
- "summary": a 2-3 sentence summary of the key content
- "tags": an array of 3-5 relevant tags (lowercase, single words or short phrases)${collectionsHint}

URL: ${url}

Content:
${content.slice(0, 4000)}

Return ONLY valid JSON, no markdown formatting.`

  const response = await chatCompletion([{ role: 'user', content: prompt }])

  try {
    const cleaned = response.replace(/```json\n?|\n?```/g, '').trim()
    return JSON.parse(cleaned)
  } catch {
    return {
      title: '',
      description: '',
      summary: '',
      tags: [],
      collection: '',
    }
  }
}

export function isModelLoaded(): boolean {
  return true
}
