import { useEffect, useState } from "react";
import { WifiOff, Loader2 } from "lucide-react";

function formatStatus(online: boolean, checking: boolean) {
  if (checking) return "Connecting...";
  return online ? "Online" : "Offline";
}

export function NetworkStatus() {
  const [online, setOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [checking, setChecking] = useState<boolean>(false);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    let abort = new AbortController();
    const ping = async () => {
      if (!navigator.onLine) {
        setOnline(false);
        return;
      }
      setChecking(true);
      try {
        await fetch('/sw.js', { method: 'HEAD', cache: 'no-store', signal: abort.signal });
        setOnline(true);
      } catch (e) {
        setOnline(false);
      } finally {
        setChecking(false);
      }
    };
    ping();
    const id = setInterval(() => {
      abort.abort();
      abort = new AbortController();
      ping();
    }, 15000);
    return () => {
      abort.abort();
      clearInterval(id);
    };
  }, []);

  // Show chip only when offline or checking
  if (online && !checking) return null;

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className={`flex items-center gap-2 px-3 py-2 rounded-full shadow-lg border text-sm ${
        online ? 'bg-white text-[#08796B] border-[#bde6dd]' : 'bg-[#fdecea] text-[#b71c1c] border-[#f5c6cb]'
      }`}>
        {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <WifiOff className="w-4 h-4" />}
        <span>{formatStatus(online, checking)}</span>
      </div>
    </div>
  );
}
