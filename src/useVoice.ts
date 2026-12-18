import { useEffect, useState } from "react";
import { inRoom, type Room } from "./network.ts";
export function useVoice(r: Room | undefined, allowed: boolean) {
  const [mic, toggle] = useState(false),
    [status, set] = useState("");
  const code = r?.code;
  useEffect(() => {
    if (!r || !allowed || !mic) {
      toggle(false);
      return;
    }
    let gone = false,
      running = false,
      stream: MediaStream | undefined;
    const peers = new Map<
      number,
      { pc: RTCPeerConnection; el: HTMLAudioElement }
    >();
    const call = (command: string, data = {}) => inRoom(r, command, data);
    function drop(i: number) {
      const p = peers.get(i);
      p?.pc.close();
      if (p) p.el.srcObject = null;
      peers.delete(i);
    }
    function connect(i: number) {
      drop(i);
      const pc = new RTCPeerConnection(),
        el = new Audio();
      peers.set(i, { pc, el });
      pc.ontrack = (e) => {
        el.srcObject = e.streams[0];
        void el.play().catch(() => set("Разрешите звук в браузере"));
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") {
          drop(i);
          set("Связь прервалась");
        }
      };
      for (const t of stream!.getTracks()) pc.addTrack(t, stream!);
      return pc;
    }
    async function offer(i: number, pc: RTCPeerConnection) {
      await pc.setLocalDescription();
      if (pc.iceGatheringState !== "complete")
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === "complete") done();
          };
          setTimeout(done, 2200);
        });
      if (!gone)
        await call("signal", { to: i, description: pc.localDescription });
    }
    async function tick() {
      if (gone || running || !stream) return;
      running = true;
      try {
        const { peers: ids, inbox } = await call("audio");
        if (gone) return;
        for (const id of peers.keys()) if (!ids.includes(id)) drop(id);
        for (const { from, description } of inbox) {
          if (!ids.includes(from)) continue;
          if (description.type === "offer") {
            const pc = connect(from);
            await pc.setRemoteDescription(description);
            await offer(from, pc);
          } else {
            const pc = peers.get(from)?.pc;
            if (pc?.signalingState === "have-local-offer")
              await pc.setRemoteDescription(description);
          }
        }
        for (const i of ids)
          if (i > r!.me && !peers.has(i)) await offer(i, connect(i));
        set(
          "В эфире · " +
            [...peers.values()].filter(
              (v) => v.pc.connectionState === "connected",
            ).length,
        );
      } catch {
        set("Нет связи с собеседником");
      } finally {
        running = false;
      }
    }
    let timer: number;
    set("Запрашиваем микрофон…");
    async function begin() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true },
          video: false,
        });
        if (gone) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        await call("mic", { enabled: true });
        if (gone) {
          await call("mic", { enabled: false });
          return;
        }
        timer = window.setInterval(tick, 900);
        void tick();
      } catch {
        stream?.getTracks().forEach((t) => t.stop());
        set("Микрофон недоступен");
        toggle(false);
      }
    }
    void begin();
    return () => {
      gone = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
      for (const i of peers.keys()) drop(i);
      void call("mic", { enabled: false }).catch(() => {});
    };
  }, [code, allowed, mic]);
  return {
    mic,
    status,
    toggle: () => {
      set("");
      toggle(!mic);
    },
  };
}
