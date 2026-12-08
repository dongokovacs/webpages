import { useEffect, useState } from 'react'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function PwaNotice() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null)
  const [showNotice, setShowNotice] = useState(false)
  const [ios] = useState(() => /iPad|iPhone|iPod/.test(navigator.userAgent))

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator && navigator.standalone === true)
    if (isStandalone || window.localStorage.getItem('epitoalapok-install-dismissed') === 'true') {
      return
    }

    const handleInstall = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as InstallPromptEvent)
      setShowNotice(true)
    }
    window.addEventListener('beforeinstallprompt', handleInstall)
    const timer = window.setTimeout(() => setShowNotice(true), 2500)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstall)
      window.clearTimeout(timer)
    }
  }, [])

  const dismiss = () => {
    window.localStorage.setItem('epitoalapok-install-dismissed', 'true')
    setShowNotice(false)
  }

  const install = async () => {
    if (promptEvent) {
      await promptEvent.prompt()
      await promptEvent.userChoice
      setPromptEvent(null)
      setShowNotice(false)
      return
    }
    setShowNotice(true)
  }

  if (!showNotice) return null

  return (
    <div className="install-notice" role="region" aria-label="Telepítés">
      <div>
        <strong>Használd telepített alkalmazásként</strong>
        <p>
          {ios
            ? 'A Safari Megosztás menüjében válaszd a Hozzáadás a Főképernyőhöz lehetőséget.'
            : 'A telepített alkalmazás offline is megnyitható. A haladás továbbra is ezen az eszközön marad.'}
        </p>
      </div>
      {promptEvent && (
        <button className="button button-small button-outline" type="button" onClick={() => void install()}>
          Telepítés
        </button>
      )}
      <button className="icon-button" type="button" onClick={dismiss}>
        Bezárás
      </button>
    </div>
  )
}
