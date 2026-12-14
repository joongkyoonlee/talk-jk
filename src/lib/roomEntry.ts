import { supabase } from "@/integrations/supabase/client";
import { newAnonymousName, newClientId, saveSession, type Role } from "@/lib/session";

export function roomLink(passcode: string) {
  const url = new URL("https://jtalk.lovable.app/");
  url.searchParams.set("code", passcode);
  return url.toString();
}

export function withoutRoomCode(search: string) {
  const params = new URLSearchParams(search);
  params.delete("code");
  const remaining = params.toString();
  return remaining ? `?${remaining}` : "";
}

export async function enterRoom(passcode: string, nickname = "", role: Role = "student") {
  if (!/^\d{4}$/.test(passcode)) return false;
  const { data, error } = await supabase.rpc("join_room", { p_passcode: passcode });
  const room = Array.isArray(data) ? data[0] : data;
  if (error || !room) return false;
  saveSession({
    roomId: room.id,
    passcode,
    nickname: nickname || newAnonymousName(),
    role,
    clientId: newClientId(),
  });
  return true;
}