import { beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

it("shows a password-specific message on 401 without revealing the room list", async () => {
  invoke.mockResolvedValue({ data: null, error: { context: new Response('{"error":"Unauthorized"}', { status: 401 }) } });
  render(<MemoryRouter><Admin /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText("관리자 비밀번호"), { target: { value: "wrong-test-only" } });
  fireEvent.click(screen.getByRole("button", { name: "입장" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("관리자 비밀번호가 올바르지 않습니다. 다시 입력해 주세요.");
  expect(screen.queryByText("소통방 전체 현황")).toBeNull();
  expect(sessionStorage.getItem("admin_pw_v1")).toBeNull();
});

it("clears rejected saved credentials and asks for the password again", async () => {
  sessionStorage.setItem("admin_pw_v1", "expired-test-only");
  invoke.mockResolvedValue({ data: null, error: { context: new Response(null, { status: 401 }) } });
  render(<MemoryRouter><Admin /></MemoryRouter>);
  expect(await screen.findByRole("alert")).toHaveTextContent("다시 입력해 주세요.");
  await waitFor(() => expect(sessionStorage.getItem("admin_pw_v1")).toBeNull());
});

it("does not describe a service outage as an incorrect password", async () => {
  invoke.mockResolvedValue({ data: null, error: { context: new Response(null, { status: 500 }) } });
  render(<MemoryRouter><Admin /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "입장" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("관리자 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.");
});