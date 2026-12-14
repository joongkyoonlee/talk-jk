import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import Reveal from "@/components/landing/Reveal";

const HeroScene = lazy(() => import("@/components/landing/HeroScene"));
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { loadSession, newClientId, saveSession } from "@/lib/session";
import TopSocialBar from "@/components/TopSocialBar";
import SiteNavLinks from "@/components/SiteNavLinks";
import { enterRoom, withoutRoomCode } from "@/lib/roomEntry";

const Index = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const entryStarted = useRef(false);
  // Keep the link's passcode in the join form so the room is one click away
  // even when automatic entry cannot run (blocked request, stale cached page).
  const [prefillCode] = useState(() => new URLSearchParams(location.search).get("code") ?? "");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (entryStarted.current) return;
    entryStarted.current = true;
    const params = new URLSearchParams(location.search);
    if (params.has("code")) {
      const passcode = params.get("code") || "";
      const cleanSearch = withoutRoomCode(location.search);
      setJoining(true);
      void (async () => {
        try {
          const entered = await enterRoom(passcode);
          if (entered) {
            toast({ title: "방에 입장했습니다." });
            navigate(`/room${cleanSearch}${location.hash}`, { replace: true });
            return;
          }
        } catch {
          // Match the existing passcode-entry failure feedback.
        } finally {
          setJoining(false);
        }
        navigate(`${location.pathname}${cleanSearch}${location.hash}`, { replace: true });
        toast({ title: "해당 패스코드의 방을 찾을 수 없습니다." });
      })();
      return;
    }
    const s = loadSession();
    if (s) navigate(`/room`, { replace: true });
  }, [location, navigate]);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") || "").trim();
    const room_name = String(fd.get("room_name") || "").trim();
    const host_nickname = String(fd.get("nickname") || "").trim();
    if (!title || !room_name || !host_nickname) {
      toast({ title: "모든 값을 입력하세요." });
      return;
    }
    setCreating(true);
    const { data, error } = await supabase
      .rpc("create_room", { p_title: title, p_room_name: room_name, p_host_nickname: host_nickname })
      .maybeSingle();
    setCreating(false);
    if (error || !data) {
      toast({ title: "방 생성 실패", description: error?.message });
      return;
    }
    const created = data as { id: string; passcode: string };
    saveSession({
      roomId: created.id,
      passcode: created.passcode,
      nickname: host_nickname,
      role: "instructor",
      clientId: newClientId(),
    });
    toast({ title: `방이 생성되었습니다`, description: `패스코드 ${created.passcode}` });
    navigate("/room");
  }

  async function handleJoin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const pass = String(fd.get("passcode") || "").trim();
    const nickname = String(fd.get("nickname") || "").trim();
    const role = (String(fd.get("role") || "student") as "instructor" | "student");
    if (!/^\d{4}$/.test(pass)) return toast({ title: "패스코드는 숫자 4자리여야 합니다." });
    setJoining(true);
    let entered = false;
    try {
      entered = await enterRoom(pass, nickname, role);
    } catch {
      // Match the existing passcode-entry failure feedback.
    } finally {
      setJoining(false);
    }
    if (!entered) return toast({ title: "해당 패스코드의 방을 찾을 수 없습니다." });
    toast({ title: "방에 입장했습니다." });
    navigate("/room");
  }

  return (
    <div className="min-h-screen bg-gradient-hero">
      <TopSocialBar />

      {/* Hero — dark stage with live 3D scene */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="absolute inset-0 bg-hero-stage" aria-hidden />
        <header className="relative z-10 border-b border-primary-foreground/10">
          <div className="container flex h-16 items-center justify-between">
            <a href="/" className="flex items-center gap-3">
              <span className="font-display text-2xl italic tracking-wide">J talk</span>
              <span className="hidden sm:inline text-[10px] uppercase tracking-[0.32em] text-primary-foreground/50">Learning Lounge</span>
            </a>
            <nav className="hidden md:flex items-center gap-8 text-sm text-primary-foreground/70">
              <a href="#join" className="hover:text-accent transition">입장하기</a>
              <a href="#create" className="hover:text-accent transition">방 만들기</a>
              <a href="#features" className="hover:text-accent transition">기능</a>
            </nav>
            <a href="#create" className="pill-gold hidden sm:inline-flex">방 만들기 <Sparkles className="ml-1" /></a>
          </div>
        </header>

        <div className="container relative z-10 grid items-center gap-6 py-16 md:grid-cols-[1.05fr_1fr] md:py-24 lg:py-28">
          <div>
            <motion.p
              className="eyebrow !text-accent"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              Realtime Classroom Platform
            </motion.p>
            <h1 className="mt-6 font-display text-5xl leading-[1.02] md:text-6xl lg:text-7xl">
              {["Where every", "voice finds", "its room."].map((line, k) => (
                <span key={line} className="block overflow-hidden">
                  <motion.span
                    className={k === 2 ? "block italic text-gradient-gold" : "block"}
                    initial={{ y: "110%" }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.9, delay: 0.15 + k * 0.12, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>
            <motion.p
              className="mt-8 max-w-md text-base leading-relaxed text-primary-foreground/65"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.8 }}
            >
              Live messages, questions and anonymous polls — one passcode, the whole class in sync.
            </motion.p>
            <motion.div
              className="mt-10 flex flex-wrap items-center gap-4"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.85, duration: 0.7 }}
            >
              <a href="#join" className="pill-gold">입장하기 <ArrowRight className="ml-1" /></a>
              <span className="text-xs uppercase tracking-[0.28em] text-primary-foreground/45">4-digit passcode entry</span>
            </motion.div>
          </div>
          <div className="relative h-[320px] md:h-[480px]" aria-hidden>
            <Suspense fallback={<div className="absolute inset-0 m-auto h-40 w-40 rounded-full bg-accent/30 blur-3xl" />}>
              <HeroScene />
            </Suspense>
          </div>
        </div>

        <div className="relative z-10 border-t border-primary-foreground/10 overflow-hidden py-4">
          <div className="marquee flex w-max gap-12 text-[11px] uppercase tracking-[0.34em] text-primary-foreground/40">
            {Array.from({ length: 2 }).flatMap((_, r) =>
              ["Live Messages", "Anonymous Polls", "Opinion Cards", "File Sharing", "Instant Export", "Pinned Notices"].map((t) => (
                <span key={`${r}-${t}`} className="flex items-center gap-12">{t}<span className="text-accent">✦</span></span>
              )),
            )}
          </div>
        </div>
      </section>

      <section className="container pt-20 pb-10 text-center">
        <Reveal>
          <p className="eyebrow">Get started</p>
          <h2 className="mt-4 font-display text-4xl md:text-5xl">Open a room, <span className="italic text-accent">invite the class.</span></h2>
        </Reveal>
      </section>

      {/* Forms */}
      <section className="container pb-24 grid gap-6 md:grid-cols-2 max-w-5xl">
        <form id="create" onSubmit={handleCreate} className="surface-card lift-card p-8 md:p-10 animate-fade-up">
          <p className="eyebrow">01 · For Instructor</p>
          <h2 className="font-serif text-2xl md:text-3xl mt-3 mb-6">새 대화방 만들기</h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="c-title">교육 제목</Label>
              <Input id="c-title" name="title" placeholder="예) 2026 봄학기 데이터 리터러시" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-room">방 이름</Label>
              <Input id="c-room" name="room_name" placeholder="예) 1주차 오프닝" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-nick">강사 닉네임</Label>
              <Input id="c-nick" name="nickname" placeholder="예) 김강사" required />
            </div>
            <button disabled={creating} className="pill-dark w-full mt-2 disabled:opacity-60">
              {creating ? "생성 중..." : "대화방 개설하기"}
              <ArrowRight />
            </button>
            <p className="text-xs text-muted-foreground text-center mt-2">
              생성 즉시 4자리 패스코드가 발급됩니다.
            </p>
          </div>
        </form>

        <form id="join" onSubmit={handleJoin} className="surface-card lift-card gold-edge p-8 md:p-10 animate-fade-up">
          <p className="eyebrow">02 · For Everyone</p>
          <h2 className="font-serif text-2xl md:text-3xl mt-3 mb-6">패스코드로 입장</h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="j-pass">4자리 패스코드</Label>
              <Input
                id="j-pass"
                name="passcode"
                inputMode="numeric"
                maxLength={4}
                placeholder="0000"
                defaultValue={prefillCode}
                className="tracking-[0.4em] text-center text-lg"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="j-nick">닉네임 <span className="text-xs text-muted-foreground">(선택)</span></Label>
              <Input id="j-nick" name="nickname" placeholder="비워두면 익명으로 입장합니다" />
            </div>
            <div className="space-y-2">
              <Label>역할</Label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-3 cursor-pointer hover:bg-muted has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:checked]:border-primary transition">
                  <input type="radio" name="role" value="student" defaultChecked className="sr-only" />
                  <span className="text-sm font-medium">학습자</span>
                </label>
                <label className="flex items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-3 cursor-pointer hover:bg-muted has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:checked]:border-primary transition">
                  <input type="radio" name="role" value="instructor" className="sr-only" />
                  <span className="text-sm font-medium">강사</span>
                </label>
              </div>
            </div>
            <button disabled={joining} className="pill-outline w-full mt-2 disabled:opacity-60">
              {joining ? "확인 중..." : "입장하기"}
              <ArrowRight />
            </button>
          </div>
        </form>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-border/60 bg-ivory-deep/40">
        <div className="container py-20 grid gap-10 md:grid-cols-3">
          {[
            { e: "MESSAGES", t: "실시간 메시지 & 공지", d: "강사가 올린 공지·메시지·이미지가 즉시 모든 화면에 도달합니다." },
            { e: "OPINIONS", t: "수강생 의견 카드", d: "질문·건의·느낀점 카테고리로 정리된 의견이 카드로 흐릅니다." },
            { e: "POLL", t: "익명 투표 & 집계", d: "1인 1표 익명 투표, 막대그래프로 참여 인원과 비율을 즉시 표시." },
          ].map((f, k) => (
            <Reveal key={f.t} delay={k * 0.12} className="surface-card lift-card p-8">
              <p className="font-display text-5xl italic text-accent/70">0{k + 1}</p>
              <p className="eyebrow mt-4">{f.e}</p>
              <h3 className="font-serif text-xl mt-3">{f.t}</h3>
              <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{f.d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <footer className="border-t border-border/60">
        <div className="container py-10 flex flex-col items-center gap-6 text-xs text-muted-foreground">
          <SiteNavLinks className="justify-center text-[13px]" />
          <div className="flex w-full flex-col md:flex-row items-center justify-between gap-4">
            <span className="font-display tracking-[0.3em] uppercase">J · talk · Lounge</span>
            <span>데모 환경 · 입력된 데이터는 모든 참여자가 열람할 수 있습니다.</span>
            <a href="/admin" className="hover:text-foreground transition underline-offset-4 hover:underline">
              관리자
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
