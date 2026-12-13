import { useState, useEffect } from "react";
import LandingPage from "./components/LandingPage";
import WaitingScreen from "./components/WaitingScreen";
import GameScreen from "./components/GameScreen";
import InstallPrompt from "./components/InstallPrompt";
import { useMatchmaking } from "./hooks/useMatchmaking";
import { usePresence } from "./hooks/usePresence";
import { AlertCircle } from "lucide-react";

function readRoomFromUrl(): string | null {
  try {
    const p = new URLSearchParams(window.location.search);
    return p.get("room");
  } catch {
    return null;
  }
}

function setRoomInUrl(roomId: string | null) {
  try {
    const url = new URL(window.location.href);
    if (roomId) url.searchParams.set("room", roomId);
    else url.searchParams.delete("room");
    window.history.replaceState({}, "", url.toString());
  } catch {}
}

function App() {
  const {
    status, roomId, country, isBotMatch,
    startMatchmaking, cancelMatchmaking,
    createFriendRoom, joinFriendRoom,
  } = useMatchmaking();
  const onlineCount = usePresence();

  const [invitedRoom, setInvitedRoom] = useState<string | null>(() => readRoomFromUrl());
  const [isFriendSession, setIsFriendSession] = useState(false);

  // اگر URL پارامتر room داشت و کاربر هنوز در LandingPage است، آن را نگه دار
  useEffect(() => {
    if (status === "idle") {
      const fromUrl = readRoomFromUrl();
      if (fromUrl) setInvitedRoom(fromUrl);
    }
  }, [status]);

  const handleStartRandom = (c: string) => {
    setInvitedRoom(null);
    setIsFriendSession(false);
    setRoomInUrl(null);
    startMatchmaking(c);
  };

  const handleCreateRoom = (c: string) => {
    const id = createFriendRoom(c);
    setIsFriendSession(true);
    setInvitedRoom(null);
    setRoomInUrl(id);
  };

  const handleJoinRoom = (id: string, c: string) => {
    joinFriendRoom(id, c);
    setIsFriendSession(true);
    setInvitedRoom(null);
    setRoomInUrl(id);
  };

  const handleExitFriend = () => {
    cancelMatchmaking();
    setIsFriendSession(false);
    setRoomInUrl(null);
  };

  return (
    <div className="w-full min-h-full bg-paper selection:bg-tomato selection:text-paper">
      {status === "idle" && (
        <LandingPage
          onStart={handleStartRandom}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onlineCount={onlineCount}
          invitedRoomId={invitedRoom}
        />
      )}

      {status === "waiting" && <WaitingScreen onCancel={cancelMatchmaking} />}

      {status === "error" && (
        <div className="min-h-full flex flex-col items-center justify-center p-6 text-center">
          <AlertCircle className="w-16 h-16 text-tomato mb-4" />
          <h2 className="font-display text-2xl font-bold mb-2">
            {isFriendSession ? "Room unavailable" : "Connection Failed"}
          </h2>
          <p className="text-ink/60 mb-6 max-w-sm">
            {isFriendSession
              ? "This room is full or has ended. Ask your friend for a new link."
              : "Could not connect to the game server. Please make sure the backend is running."}
          </p>
          <button
            onClick={isFriendSession ? handleExitFriend : cancelMatchmaking}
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
          duration={15}
          isBotMatch={isBotMatch}
          isFriendRoom={isFriendSession}
          onNext={isFriendSession ? handleExitFriend : () => {
            cancelMatchmaking();
            startMatchmaking(country);
          }}
          onCancel={isFriendSession ? handleExitFriend : cancelMatchmaking}
        />
      )}

      <InstallPrompt show={status === "idle"} />
    </div>
  );
}

export default App;
