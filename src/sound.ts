import { useEffect } from "react";
import type { Prefs } from "./profile.ts";
import type { View } from "./game.ts";
let ctx: AudioContext;
export function unlock() {
  ctx ??= new AudioContext();
  void ctx.resume();
}
function note(
  bus: GainNode,
  pitch: number,
  t: number,
  duration: number,
  level: number,
  type: OscillatorType = "sine",
) {
  const osc = ctx.createOscillator(),
    env = ctx.createGain();
  osc.type = type;
  osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(level, t + 0.018);
  env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(env).connect(bus);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}
export function useSound(on: boolean, p: Prefs, g?: View) {
  useEffect(() => {
    if (!on) return;
    const music = ctx.createGain(),
      rain = ctx.createGain();
    music.gain.value = p.music / 100;
    rain.gain.value = (p.effects / 100) * 0.085;
    music.connect(ctx.destination);
    rain.connect(ctx.destination);
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
      data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() - 0.5) * (0.65 + 0.35 * Math.sin(i / 1750) ** 2);
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2300;
    src.buffer = buffer;
    src.loop = true;
    src.connect(filter).connect(rain);
    src.start();
    const chords = [
      [38, 53, 57, 60, 64],
      [31, 53, 56, 59, 64],
      [36, 51, 55, 58, 62],
      [33, 52, 55, 58, 61],
    ];
    let bar = 0,
      at = ctx.currentTime + 0.05;
    const play = () => {
      if (at > ctx.currentTime + 0.4) return;
      at = Math.max(ctx.currentTime, at);
      const [bass, ...keys] = chords[bar % 4];
      for (const [i, offset] of [0, 7, 12, 10].entries())
        note(music, bass + offset, at + i * 0.82, 0.82, 0.16, "triangle");
      keys.forEach((n, i) => {
        note(music, n, at + 0.5 + i * 0.018, 2.1, 0.075);
        note(music, n, at + 2.18 + i * 0.012, 0.92, 0.052);
      });
      const tune = [
        [69, 72, 76],
        [74, 71, 68],
        [67, 70, 74],
        [73, 70, 67],
      ][bar % 4];
      tune.forEach((n, i) =>
        note(music, n, at + [0, 1.36, 1.64][i], 1.5, 0.063),
      );
      bar++;
      at += 3.28;
    };
    play();
    const timer = setInterval(play, 160);
    return () => {
      clearInterval(timer);
      src.stop();
      music.disconnect();
      rain.disconnect();
    };
  }, [on, p.music, p.effects]);
  useEffect(() => {
    if (!on) return;
    const bus = ctx.createGain();
    bus.gain.value = p.effects / 100;
    bus.connect(ctx.destination);
    const pitches = g?.phase === "night" ? [50, 53, 57] : [62, 69, 74];
    pitches.forEach((n, i) =>
      note(bus, n, ctx.currentTime + i * 0.105, 1.4, 0.15),
    );
    if (g && p.voice && window.speechSynthesis) {
      const line = new SpeechSynthesisUtterance(
        g.winner
          ? "Игра завершена. Победитель: " + g.winner
          : g.phase === "night"
            ? "Город засыпает. Наступает ночь."
            : g.phase === "vote"
              ? "Время голосовать."
              : "Город просыпается. День " + g.day + ". Начинаем обсуждение.",
      );
      line.lang = "ru-RU";
      line.rate = 0.93;
      line.volume = p.effects / 100;
      window.speechSynthesis.speak(line);
    }
    return () => {
      bus.disconnect();
      window.speechSynthesis?.cancel();
    };
  }, [on, g?.phase, g?.day, p.voice, p.effects]);
}
