import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { env } from "./env";

const WS_URL = env.NEXT_PUBLIC_WS_URL;

export function useSocket({
  projectId,
  authToken,
}: {
  projectId: string | null;
  authToken: string | null;
}) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!projectId || !authToken) return;

    const socket = io(WS_URL, {
      auth: { token: authToken },
      transports: ["websocket"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    socket.emit("join-project", { projectId });

    socketRef.current = socket;

    return () => {
      socket.emit("leave-project", { projectId });
      socket.disconnect();
    };
  }, [projectId, authToken]);

  return socketRef.current;
}

export type { Socket };
