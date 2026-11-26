import { createRealtimeClient } from "@neon/realtime/client";
import { RealtimeProvider } from "@neon/realtime-react";

const realtimeUrl = import.meta.env.VITE_NEON_REALTIME_URL;
const client = realtimeUrl ? createRealtimeClient({ url: realtimeUrl }) : null;

export default function NeonRealtimeProvider({ children }) {
  if (!client) return children;

  return <RealtimeProvider client={client}>{children}</RealtimeProvider>;
}
