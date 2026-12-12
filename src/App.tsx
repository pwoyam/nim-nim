import LandingPage from "./components/LandingPage";
import WaitingScreen from "./components/WaitingScreen";
import GameScreen from "./components/GameScreen";
import InstallPrompt from "./components/InstallPrompt";
import { useMatchmaking } from "./hooks/useMatchmaking";
import { usePresence } from "./hooks/usePresence";
import { AlertCircle } from "lucide-react";

function App() {
  const { status, roomId, country, duration, isBotMatch, startMatchmaking, cancelMatchmaking } =
    useMatchmaking();
  const onlineCount = usePresence();

  return (
    <div className="w-full min-h-full bg-paper selection:bg-tomato selection:text-paper">
      {status === "idle" && <LandingPage onStart={startMatchmaking} onlineCount={onlineCount} />}

      {status === "waiting" && <WaitingScreen onCancel={cancelMatchmaking} />}

      {status === "error" && (
        <div className="min-h-full flex flex-col items-center justify-center p-6 text-center">
          <AlertCircle className="w-16 h-16 text-tomato mb-4" />
          <h2 className="font-display text-2xl font-bold mb-2">Connection Failed</h2>
          <p className="text-ink/60 mb-6 max-w-sm">
            Could not connect to the game server. Please make sure the backend is running.
          </p>
          <button
            onClick={cancelMatchmaking}
            className="px-6 py-3 bg-ink text-paper rounded-xl font-bold shadow-offset"
          >
            Go Back
          </button>
        </div>
      )}

      {status === "matched" && roomId && country && (
        <GameScreen
          roomId={roomId}
          myCountry={country}
          duration={duration}
          isBotMatch={isBotMatch}
          onNext={() => {
            cancelMatchmaking();
            startMatchmaking(country, duration);
          }}
        />
      )}

      <InstallPrompt show={status === "idle"} />
    </div>
  );
}

export default App;
