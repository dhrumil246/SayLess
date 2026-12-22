import { useCallback, useEffect, useRef, useState } from 'react'

// Minimal Web Speech API typings (not in lib.dom for all browsers).
interface SpeechResultEvent {
  resultIndex: number
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
}
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: SpeechResultEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type RecognitionCtor = new () => Recognition

const Ctor: RecognitionCtor | undefined =
  typeof window === 'undefined'
    ? undefined
    : ((window as unknown as Record<string, RecognitionCtor | undefined>).SpeechRecognition ??
      (window as unknown as Record<string, RecognitionCtor | undefined>).webkitSpeechRecognition)

export type SpeechState = 'unsupported' | 'idle' | 'recording' | 'denied' | 'error'

/**
 * Hold-to-talk speech input. The transcript is handed to `onText` and lands in the
 * editable draft: nothing is sent until the player confirms it.
 */
export function useSpeech(onText: (finalText: string, interim: string) => void) {
  const [state, setState] = useState<SpeechState>(Ctor ? 'idle' : 'unsupported')
  const rec = useRef<Recognition | null>(null)
  const onTextRef = useRef(onText)
  useEffect(() => {
    onTextRef.current = onText
  })

  const start = useCallback(() => {
    if (!Ctor || rec.current) return
    const r = new Ctor()
    r.lang = 'en-US'
    r.interimResults = true
    r.continuous = true
    let finalText = ''
    r.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finalText += res[0].transcript
        else interim += res[0].transcript
      }
      onTextRef.current(finalText.trim(), interim.trim())
    }
    r.onerror = (e) => {
      setState(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : 'error')
    }
    r.onend = () => {
      rec.current = null
      setState((s) => (s === 'recording' ? 'idle' : s))
    }
    rec.current = r
    setState('recording')
    try {
      r.start()
    } catch {
      rec.current = null
      setState('error')
    }
  }, [])

  const stop = useCallback(() => rec.current?.stop(), [])

  useEffect(() => () => rec.current?.abort(), [])

  return { state, start, stop }
}
