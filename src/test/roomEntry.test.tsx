import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Index from "@/pages/Index";
import { enterRoom, roomLink, withoutRoomCode } from "@/lib/roomEntry";
import { loadSession, saveSession } from "@/lib/session";

const { rpc, toast } = vi.hoisted(() => ({ rpc: vi.fn(), toast: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("@/hooks/use-toast", () => ({ toast }));
vi.mock("@/components/TopSocialBar", () => ({ default: () => null }));
vi.mock("@/components/SiteNavLinks", () => ({ default: () => null }));

function Address() {
  const location = useLocation();
  return <output data-testid="address">{location.pathname}{location.search}{location.hash}</output>;
}

function openLink(search: string) {
  render(<MemoryRouter initialEntries={[`/${search}`]}>
    <Address />
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/room" element={<div>Entered room</div>} />
    </Routes>
  </MemoryRouter>);
}

describe("room code links", () => {
  beforeEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.clearAllMocks();
    rpc.mockResolvedValue({ data: [{ id: "room-1234" }], error: null });
  });

  it("automatically enters code 1234 as an anonymous student and removes code", async () => {
    openLink("?code=1234");
    await screen.findByText("Entered room");
    expect(rpc).toHaveBeenCalledExactlyOnceWith("join_room", { p_passcode: "1234" });
    expect(loadSession()).toMatchObject({ roomId: "room-1234", passcode: "1234", role: "student" });
    expect(loadSession()?.nickname).toBeTruthy();
    expect(screen.getByTestId("address").textContent).toBe("/room");
  });

  it("shows the existing missing-room feedback for an unknown code without entering", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    openLink("?code=9999");
    await waitFor(() => expect(toast).toHaveBeenCalledWith({ title: "해당 패스코드의 방을 찾을 수 없습니다." }));
    expect(loadSession()).toBeNull();
    expect(screen.getByTestId("address").textContent).toBe("/");
  });

  it("keeps the link's passcode in the join form when automatic entry fails", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    openLink("?code=9999");
    await waitFor(() => expect(toast).toHaveBeenCalledWith({ title: "해당 패스코드의 방을 찾을 수 없습니다." }));
    expect(screen.getByLabelText("4자리 패스코드")).toHaveValue("9999");
  });

  it("rejects invalid code rather than restoring a previously saved room", async () => {
    saveSession({ roomId: "old-room", passcode: "1289", role: "instructor", clientId: "old-client" });
    openLink("?code=abc");
    await waitFor(() => expect(toast).toHaveBeenCalledWith({ title: "해당 패스코드의 방을 찾을 수 없습니다." }));
    expect(rpc).not.toHaveBeenCalled();
    expect(screen.getByTestId("address").textContent).toBe("/");
  });

  it("keeps manual entry nickname and role with the same session creation", async () => {
    expect(await enterRoom("1234", "강사", "instructor")).toBe(true);
    expect(loadSession()).toMatchObject({ passcode: "1234", nickname: "강사", role: "instructor" });
  });

  it("creates the published dedicated link and preserves leading zeroes", () => {
    expect(roomLink("1234")).toBe("https://jtalk.lovable.app/?code=1234");
    expect(roomLink("0123")).toBe("https://jtalk.lovable.app/?code=0123");
  });

  it("removes only code while preserving other query parameters", () => {
    expect(withoutRoomCode("?code=1234&promo=1")).toBe("?promo=1");
  });
});