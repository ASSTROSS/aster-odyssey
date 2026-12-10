import { lazy, Suspense } from 'react'
import { HomePage } from './pages/HomePage'
import { AvatarSelectionProvider } from './pages/AvatarSelectionProvider'
import { useGameStore } from './game/uiAdapter'
import './styles/theme.css'
import './styles/game.css'

const MissionLibraryPage = lazy(() =>
  import('./pages/MissionLibraryPage').then((m) => ({ default: m.MissionLibraryPage })),
)
const GameplayPage = lazy(() =>
  import('./pages/GameplayPage').then((m) => ({ default: m.GameplayPage })),
)
const MissionBriefPage = lazy(() =>
  import('./pages/MissionBriefPage').then((m) => ({ default: m.MissionBriefPage })),
)
const XplorationPage = lazy(() =>
  import('./xploration/XplorationPage').then((m) => ({ default: m.XplorationPage })),
)

function RouteLoadingFallback() {
  return (
    <div
      className="page"
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: '#050b18',
        color: '#e2e8f0',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '0.78rem', letterSpacing: '0.18em', color: '#38bdf8', fontWeight: 800 }}>
          ASTER ODYSSEY · DEEP SPACE LINK
        </div>
        <p style={{ marginTop: '0.5rem', fontSize: '1rem', fontWeight: 600 }}>
          Initializing mission module…
        </p>
      </div>
    </div>
  )
}

function App() {
  const screen = useGameStore((state) => state.screen)
  const returnToLibrary = useGameStore((state) => state.returnToLibrary)
  const markExclusiveComplete = useGameStore((state) => state.markExclusiveComplete)

  return (
    <AvatarSelectionProvider>
      <main className="app-shell">
        {screen === 'home' && <HomePage />}
        {screen !== 'home' && (
          <Suspense fallback={<RouteLoadingFallback />}>
            {screen === 'library' && <MissionLibraryPage />}
            {screen === 'gameplay' && <GameplayPage />}
            {screen === 'brief' && <MissionBriefPage />}
            {screen === 'xploration' && (
              <XplorationPage
                onReturnToLibrary={returnToLibrary}
                onMissionSuccess={markExclusiveComplete}
              />
            )}
          </Suspense>
        )}
      </main>
    </AvatarSelectionProvider>
  )
}

export default App
