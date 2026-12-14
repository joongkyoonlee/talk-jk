import { beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Admin from "@/pages/Admin";

const { invoke, writeText } = vi.hoisted(() => ({ invoke: vi.fn(), writeText: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

beforeEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.clearAllMocks();
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  writeText.mockResolvedValue(undefined);
  invoke.mockResolvedValue({ data: { rooms: [{
    id: "room-1234", title: "교육", room_name: "테스트방", host_nickname: "강사",
    passcode: "1234", created_at: "2026-12-14T12:00:00Z",
  }] }, error: null });
});

it("copies each room's published code link from the authenticated admin list", async () => {
  render(<MemoryRouter><Admin /></MemoryRouter>);
  fireEvent.change(screen.getByPlaceholderText("관리자 비밀번호"), { target: { value: "test-only" } });
  fireEvent.click(screen.getByRole("button", { name: "입장" }));
  fireEvent.click(await screen.findByRole("button", { name: "전용 링크 복사" }));
  expect(writeText).toHaveBeenCalledExactlyOnceWith("https://jtalk.lovable.app/?code=1234");
});