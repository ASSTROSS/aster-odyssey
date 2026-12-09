import { HomePage } from './pages/HomePage'
import { MissionLibraryPage } from './pages/MissionLibraryPage'
import { GameplayPage } from './pages/GameplayPage'
import { MissionBriefPage } from './pages/MissionBriefPage'
import { XplorationPage } from './xploration/XplorationPage'
import { AvatarSelectionProvider } from './pages/AvatarSelectionProvider'
import { useGameStore } from './game/uiAdapter'
import './styles/theme.css'
import './styles/game.css'

function App() {
  const screen = useGameStore((state) => state.screen)
  const returnToLibrary = useGameStore((state) => state.returnToLibrary)
  const markExclusiveComplete = useGameStore((state) => state.markExclusiveComplete)

  return (
    <AvatarSelectionProvider>
      <main className="app-shell">
        {screen === 'home' && <HomePage />}
        {screen === 'library' && <MissionLibraryPage />}
        {screen === 'gameplay' && <GameplayPage />}
        {screen === 'brief' && <MissionBriefPage />}
        {screen === 'xploration' && (
          <XplorationPage
            onReturnToLibrary={returnToLibrary}
            onMissionSuccess={markExclusiveComplete}
          />
        )}
      </main>
    </AvatarSelectionProvider>
  )
}

export default App
