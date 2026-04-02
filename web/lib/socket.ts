import { useEffect, useState, useCallback } from "react";
import { io, type Socket } from "socket.io-client";
import { env } from "./env";
import { useQueryClient } from "@tanstack/react-query";

const WS_URL = env.NEXT_PUBLIC_WS_URL;

export function useSocket({
  projectId,
  authToken,
}: {
  projectId: string | null;
  authToken: string | null;
}) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const queryClient = useQueryClient();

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

    // Listen for task updates from other users
    socket.on("task.updated", () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    });

    socket.on("task.created", () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    });

    socket.on("task.deleted", () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    });

    socket.on("task.moved", () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    });

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSocket(socket);

    return () => {
      socket.emit("leave-project", { projectId });
      socket.off("task.updated");
      socket.off("task.created");
      socket.off("task.deleted");
      socket.off("task.moved");
      socket.disconnect();
    };
  }, [projectId, authToken, queryClient]);

  return socket;
}

// Hook to broadcast task updates
export function useTaskBroadcast() {
  const broadcastUpdate = useCallback((projectId: string, taskId: string, data: unknown) => {
    // This will be called after optimistic updates to notify other users
    if (typeof window !== "undefined") {
      const socket = (window as unknown as { __socket?: Socket }).__socket;
      if (socket) {
        socket.emit("task.update", { projectId, taskId, data });
      }
    }
  }, []);

  return { broadcastUpdate };
}

export type { Socket };
