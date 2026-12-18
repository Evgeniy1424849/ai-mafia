import { useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Newspaper,
  Play,
  Check,
  LockKeyhole,
} from "lucide-react";
import type { Controller } from "./useGame.ts";
import {
  modes,
  settings,
  roles,
  tips,
  stories,
  type View,
  judge,
} from "./game.ts";
import type { RecordCard } from "./profile.ts";
const info = [
  "Выберите стол и вычислите мафию. За большим столом к игре присоединяются дон и ещё четыре особые роли.",
  "Семь мест. Через 30 секунд обсуждения начинается голосование.",
  "Особые роли города определяются случайно. Их состав станет известен в финале.",
  "Вы комиссар. Утром получите улику о паре подозреваемых. Сопоставьте её с результатом своей проверки.",
  "У мафии нет ночной переписки и подсказок напарника.",
  "Мафия, доктор и комиссар остаются за столом. Назначьте остальные роли или оставьте места мирным.",
  "Серия из трёх партий. Выиграйте хотя бы две. Сложность растёт с каждым раундом.",
  "Три связанных дела. Победа открывает следующую главу.",
  "Победите сегодня за классическим столом с одной дополнительной ролью. Задание меняется в полночь по UTC.",
];
export function Scenario({
  c,
  page,
  open,
  options,
}: {
  c: Controller;
  page: string;
  open: (v: string) => void;
  options: React.ReactNode;
}) {
  const mode = modes.indexOf(page);
  const selected = c.prefs.special;
  const conf = settings({ ...c.prefs, mode });
  const max = conf.size - (conf.size === 7 ? 4 : 5);
  const series = c.list.filter((x) => x.mode === 6);
  const turn = series.length % 3;
  const daily = c.list.some(
    (x) =>
      x.mode === 8 &&
      x.win &&
      x.utcDay === new Date().toISOString().slice(0, 10),
  );
  const play = (chapter = 0) =>
    c.act({
      type: "start",
      options: { mode, chapter, ...(mode === 6 ? { level: turn } : {}) },
    });
  if (page === "Варианты игры")
    return (
      <div className="modes">
        {modes.map((m, i) => (
          <button key={m} onClick={() => open(m)}>
            <span>
              {m}
              <small>{info[i]}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </div>
    );
  if (page === "Коллекция")
    return (
      <div className="catalog">
        {roles.map((r) => (
          <details key={r}>
            <summary>
              {r} · {c.list.filter((a) => a.role === r).length} партий
            </summary>
            <p>{tips[r]}</p>
          </details>
        ))}
      </div>
    );
  if (mode < 0) return null;
  return (
    <div className="fields">
      <button className="backLink" onClick={() => open("Варианты игры")}>
        <ChevronLeft size={16} />
        Все режимы
      </button>
      <p>{info[mode]}</p>
      {mode === 8 && (
        <p>
          {daily
            ? "Задание выполнено"
            : "Роль дня: " + roles[9 + new Date().getUTCDay()]}
        </p>
      )}
      {mode === 7 ? (
        stories.map((s, i) => {
          const locked =
            i > 0 &&
            !c.list.some((x) => x.mode === 7 && x.chapter === i - 1 && x.win);
          return (
            <button
              key={i}
              disabled={c.busy || locked}
              className="option"
              onClick={() => play(i)}
            >
              {locked ? (
                <LockKeyhole />
              ) : c.list.some(
                  (x) => x.mode === 7 && x.chapter === i && x.win,
                ) ? (
                <Check />
              ) : (
                <Play />
              )}
              <span>
                {i + 1}. {s.title}
                <small>{locked ? "Завершите предыдущее дело" : s.intro}</small>
              </span>
            </button>
          );
        })
      ) : (
        <>
          {mode === 6 ? (
            <p>
              Следующая партия · {turn + 1} из 3. Побед в серии:{" "}
              {series.slice(0, turn).filter((x) => x.win).length}.
            </p>
          ) : (
            ![1, 8].includes(mode) && options
          )}
          {mode === 5 && (
            <>
              <h3>
                Особые роли · {conf.special?.length} из {max}
              </h3>
              {roles.map((r, i) =>
                i < 5 ? null : (
                  <label key={r}>
                    <span>
                      {r}
                      <small>{tips[r]}</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={conf.special?.includes(i)}
                      disabled={
                        conf.special?.length === max &&
                        !conf.special?.includes(i)
                      }
                      onChange={() =>
                        c.update({
                          special: conf.special?.includes(i)
                            ? selected.filter((n) => n !== i)
                            : [...(conf.special ?? []), i],
                        })
                      }
                    />
                  </label>
                ),
              )}
            </>
          )}
          <button className="primary" disabled={c.busy} onClick={() => play()}>
            {c.busy ? "Раздаём роли…" : "Играть · " + conf.size + " мест"}
          </button>
        </>
      )}
      {c.error && <small role="alert">{c.error}</small>}
    </div>
  );
}
export function Replay({ record }: { record: RecordCard }) {
  const [i, go] = useState(0),
    [playing, set] = useState(false);
  const lines = record.replay;
  useEffect(() => {
    if (!playing || i >= lines.length - 1) return;
    const t = setTimeout(() => go(i + 1), 1600);
    return () => clearTimeout(t);
  }, [playing, i, lines.length]);
  const line = lines[i];
  return (
    <div className="replay">
      <h3>{line.id < 0 ? "Ведущий" : record.players[line.id]}</h3>
      <p>{line.text}</p>
      <div>
        <button aria-label="Назад" disabled={!i} onClick={() => go(i - 1)}>
          <ChevronLeft />
        </button>
        <button
          onClick={() => {
            if (i === lines.length - 1) {
              go(0);
              set(true);
            } else set(!playing);
          }}
        >
          {i === lines.length - 1 ? "Сначала" : playing ? "Стоп" : "Повтор"} ·{" "}
          {i + 1}/{lines.length}
        </button>
        <button
          aria-label="Вперёд"
          disabled={i >= lines.length - 1}
          onClick={() => go(i + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
export function NewspaperPanel({ g }: { g: View }) {
  return (
    <details className="gazette">
      <summary>
        <Newspaper size={17} />
        Городская хроника · День {g.day}
      </summary>
      {g.chat
        .filter((l) => l.id < 0 && !l.secret && !l.text.includes("→"))
        .map((l, i) => (
          <p key={i}>{l.text}</p>
        ))}
    </details>
  );
}
export function Links({ c, g }: { c: Controller; g: View }) {
  const [a, set] = useState(0),
    [b, other] = useState(1);
  const links = c.notes.links ?? [];
  return (
    <details>
      <summary>Связи между игроками</summary>
      <div className="relations">
        {[a, b].map((v, i) => (
          <select
            key={i}
            aria-label={"Участник " + (i + 1)}
            value={v}
            onChange={(e) => (i ? other : set)(+e.target.value)}
          >
            {g.players.map((p, id) => (
              <option key={id} value={id}>
                {p.name}
              </option>
            ))}
          </select>
        ))}
        <button
          disabled={
            a === b ||
            links.some((pair) => pair.includes(a) && pair.includes(b))
          }
          onClick={() => c.note({ ...c.notes, links: [...links, [a, b]] })}
        >
          Связать
        </button>
      </div>
      {links.map(([x, y], i) => (
        <button
          key={i}
          className="option"
          onClick={() =>
            c.note({ ...c.notes, links: links.filter((_, j) => j !== i) })
          }
        >
          {g.players[x].name} ↔ {g.players[y].name} · Убрать
        </button>
      ))}
    </details>
  );
}
export function Chart({ votes, g }: { votes: [number, number][]; g: View }) {
  const counts = g.players
    .map((p, i) => ({
      name: p.name,
      n: votes.reduce(
        (sum, [a, x]) =>
          sum + (i === x ? (g.reveal?.[a] === judge ? 2 : 1) : 0),
        0,
      ),
    }))
    .filter((x) => x.n)
    .sort((a, b) => b.n - a.n);
  return (
    <div className="chart">
      {counts.map(({ name, n }) => (
        <div key={name}>
          <span>{name}</span>
          <i style={{ width: (n / counts[0].n) * 100 + "%" }} />
          {n}
        </div>
      ))}
    </div>
  );
}
