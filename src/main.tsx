import { City, Directory } from "./Atlas.tsx";
import { League } from "./League.tsx";
import { Scenario, Links, Chart, NewspaperPanel, Replay } from "./City.tsx";
import { Map as CityMap, Layers } from "lucide-react";
import { modes, illusion } from "./game.ts";
import { lazy, Suspense } from "react";
import { Box, PanelsTopLeft } from "lucide-react";
import { useSound, unlock } from "./sound.ts";
import { useVoice } from "./useVoice.ts";
import { progress, continuation } from "./profile.ts";
import { mafia, roles, tips, press, don, guard, law } from "./game.ts";
import {
  Settings,
  UsersRound,
  NotebookPen,
  Mic,
  MicOff,
  Star,
  Crown,
  Eye,
  Club,
  Diamond,
  Spade,
  Maximize,
  Bookmark,
  Handshake,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Volume2,
  VolumeX,
  BookOpen,
  Play,
  ChevronDown,
  Check,
  X,
  Cpu,
  Sparkles,
  Send,
  ArrowRight,
  Sun,
  Moon,
  Vote,
  UserRound,
  VenetianMask,
  ShieldPlus,
  Search,
  LockKeyhole,
  LogOut,
  Users,
  Skull,
} from "lucide-react";
import { useGame, type Controller } from "./useGame.ts";
import { names, styles, mob, doc, cop, type View, type Role } from "./game.ts";
import "@fontsource-variable/manrope";
import "@fontsource/cinzel/latin-700.css";
import "@fontsource/pt-serif/cyrillic-700.css";
import "@fontsource/pt-serif/latin-700.css";
import "./style.css";
import "./extra.css";
import "./noir.css";
import "./city.css";
import "./theme.css";
import "./atlas.css";
const ThreeClub = lazy(() => import("./Club.tsx"));

const ids = names.map((_, id) => id);
function Face({ id }: { id: number }) {
  const Avatar =
    [UserRound, Crown, Eye, Star, Club, Diamond, Spade][-id] ?? UserRound;
  return id > 0 ? (
    <span
      className="face"
      style={{
        backgroundImage: id > 6 ? "url(/extra.png)" : undefined,
        backgroundPosition:
          ((id - 1) % 3) * 50 + "% " + ((id - 1) % 6 >= 3 ? 100 : 0) + "%",
      }}
    />
  ) : (
    <span className="face self">
      <Avatar />
    </span>
  );
}
function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <button aria-label="Закрыть" className="icon close" onClick={close}>
          <X />
        </button>
        <h2>{title}</h2>
        {children}
      </article>
    </dialog>
  );
}
function Rules() {
  return (
    <>
      <p>
        За столом от 7 до 12 игроков. У каждого есть тайная роль. Мирным нужно
        найти всю мафию. Мафия побеждает, когда её остаётся не меньше, чем
        остальных.
      </p>
      <h3>День</h3>
      <p>
        Обсудите подозрения в чате. Назовите участника по имени, чтобы услышать
        ответ. В деморежиме боты говорят до восьми раз за день.
      </p>
      <h3>Голосование</h3>
      <p>
        Нажмите «К голосованию» и выберите другого участника. Выбывает тот, у
        кого больше всего голосов. При ничьей остаются все.
      </p>
      <h3>Ночь</h3>
      <p>
        Участники мафии выбирают одну цель. Если вы в мафии, решение за вами.
        Доктор защищает одного человека, можно себя. Комиссар тайно проверяет
        одного другого участника. Мирные жители спят.
      </p>
      <p>
        Ночные действия происходят одновременно. Утром вы узнаете, кто выбыл.
        Роли раскроются в конце партии.
      </p>
      <h3>Большой стол</h3>
      <p>
        При 10-12 участниках в мафии двое рядовых и дон. Остальные играют за
        город. У каждой особой роли один владелец.
      </p>
      {roles.slice(4).map((r) => (
        <p key={r}>
          <b>{r}. </b>
          {tips[r]}
        </p>
      ))}
      <h3>Личные записи</h3>
      <p>
        Днём нажимайте на портреты, чтобы отметить подозреваемых. В свитке
        доступны блокнот, история и приватные проверки. После выбывания можно
        оставить одно последнее слово до следующей фазы.
      </p>
      <h3>С друзьями</h3>
      <p>
        Чтобы перейти к следующей фазе, каждый живой игрок подтверждает ход.
        Ночью голоса мафии решают большинством. При равенстве решает первый из
        её живых игроков за столом.
      </p>
    </>
  );
}

function Options({ c }: { c: Controller }) {
  const p = c.prefs;
  return (
    <>
      {(
        [
          [
            "size",
            "Участников",
            [7, 10, 11, 12],
            ["7 · Классика", "10", "11", "12"],
          ],
          ["level", "Сложность", [0, 1, 2], ["Легко", "Обычно", "Сложно"]],
          [
            "seconds",
            "Обсуждение",
            [0, 30, 60, 120, 180],
            ["Без таймера", "30 секунд", "1 минута", "2 минуты", "3 минуты"],
          ],
        ] as const
      ).map(([key, label, values, labels]) => (
        <label key={key}>
          {label}
          <select
            value={p[key]}
            onChange={(e) => c.update({ [key]: +e.target.value })}
          >
            {values.map((v, i) => (
              <option key={v} value={v}>
                {labels[i]}
              </option>
            ))}
          </select>
        </label>
      ))}
    </>
  );
}
function Preferences({
  c,
  on,
  toggle,
}: {
  c: Controller;
  on: boolean;
  toggle: () => void;
}) {
  const p = c.prefs;
  return (
    <div className="fields">
      {!c.game && !c.room && (
        <>
          <Options c={c} />
          <h3>Атмосфера</h3>
        </>
      )}
      <label>
        Звук
        <input type="checkbox" checked={on} onChange={toggle} />
      </label>
      {(["music", "effects"] as const).map((k) => (
        <label key={k}>
          {k === "music" ? "Джаз" : "Дождь и эффекты"}
          <input
            type="range"
            value={p[k]}
            onChange={(e) => {
              c.update({ [k]: +e.target.value });
              if (!on) toggle();
            }}
          />
        </label>
      ))}
      <label>
        Голос ведущего
        <input
          type="checkbox"
          checked={p.voice}
          onChange={() => {
            if (!on && !p.voice) toggle();
            c.update({ voice: !p.voice });
          }}
        />
      </label>
      <label>
        Анимация дождя
        <input
          type="checkbox"
          checked={p.rain}
          onChange={() => c.update({ rain: !p.rain })}
        />
      </label>
      <label>
        Реплики
        <select
          value={p.speed}
          onChange={(e) => c.update({ speed: +e.target.value })}
        >
          <option value="0">Сразу</option>
          <option value="450">Обычно</option>
          <option value="1250">Медленно</option>
        </select>
      </label>
      {document.fullscreenEnabled && (
        <button
          className="option"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen()
          }
        >
          <Maximize />
          Полный экран
        </button>
      )}
    </div>
  );
}
function Profile({ c }: { c: Controller }) {
  const { level, xp, stat, achievements, streak, favorite } = progress(c.list);
  return (
    <div className="fields">
      <label>
        Имя
        <input
          maxLength={14}
          value={c.prefs.name}
          onChange={(e) => c.update({ name: e.target.value })}
        />
      </label>
      <div className="avatars">
        {[0, -1, -2, -3, -4, -5, -6].map((id, i) => (
          <button
            aria-label={"Аватар " + (i + 1)}
            key={id}
            aria-pressed={c.prefs.avatar === id}
            onClick={() => c.update({ avatar: id })}
          >
            <Face id={id} />
          </button>
        ))}
      </div>
      <h3>
        Уровень {level} · {xp} опыта
      </h3>
      <progress value={xp % 200} max={200} />
      <small>
        25 за партию, 50 за победу и 5 за каждый голос против другой команды.
      </small>
      <p>Победы · {stat()}</p>
      <p>
        Серия побед: {streak}. Любимая роль: {favorite ?? "Пока нет"}.
      </p>
      {roles
        .filter((r) => c.list.some((x) => x.role === r))
        .map((r) => (
          <label key={r}>
            {r}
            <span>{stat(r)}</span>
          </label>
        ))}
      <h3>Достижения</h3>
      {achievements.map(([name, won]) => (
        <label key={name}>
          {name}
          {won ? <Star fill="currentColor" /> : <LockKeyhole size={16} />}
        </label>
      ))}
      <h3>История партий</h3>
      {!c.list.length && <p>Здесь появятся результаты завершённых партий.</p>}
      {c.list.map((x) => (
        <details key={x.key}>
          <summary>
            {x.date} · {x.role} · {x.win ? "Победа" : "Поражение"}
          </summary>
          <p>
            Дней за столом: {x.days}. Точных голосов: {x.correct} из {x.count}.
          </p>
          {x.replay && <Replay record={x} />}
          {x.mistakes.map((t) => (
            <small key={t}>{t}</small>
          ))}
        </details>
      ))}
    </div>
  );
}
function RoomPanel({ c }: { c: Controller }) {
  const [code, set] = useState(""),
    r = c.room;
  const [copied, copy] = useState(false);
  return (
    <div className="fields">
      {r ? (
        <>
          <League c={c} lobby />
          <div className="invite">{r.code}</div>
          <button
            className="option"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(r.code);
                copy(true);
              } catch {
                c.setError("Скопируйте код вручную.");
              }
            }}
          >
            {copied ? "Код скопирован" : "Скопировать код"}
          </button>
          <p>
            {r.ai ? "Режим ИИ" : "Деморежим"} · {r.players.length} из{" "}
            {r.config.size}. Свободные места займут боты.
          </p>
          {r.players.map((p, i) => (
            <div key={i} className="row">
              <Face id={p.avatar} />
              {p.name}
              {i === r.me ? " (вы)" : ""}
              {!i ? " · Ведущий" : ""}
            </div>
          ))}
          {r.me === 0 ? (
            <button
              disabled={c.busy || r.busy || (r.rated && r.players.length < 2)}
              className="primary"
              onClick={() => c.connect("begin")}
            >
              Раздать роли
            </button>
          ) : (
            <p>Ждём начала игры.</p>
          )}
        </>
      ) : (
        <>
          <label>
            Ваше имя
            <input
              maxLength={14}
              value={c.prefs.name}
              onChange={(e) => c.update({ name: e.target.value })}
            />
          </label>
          <Options c={c} />
          <button
            disabled={c.busy}
            className="primary"
            onClick={() => c.connect("create")}
          >
            Создать комнату
          </button>
          <p>Или введите код от друга на этом сервере</p>
          <input
            placeholder="Код комнаты"
            maxLength={8}
            value={code}
            onChange={(e) => set(e.target.value.trim().toUpperCase())}
          />
          <button
            className="option"
            disabled={code.length !== 8 || c.busy}
            onClick={() => c.connect("join", code)}
          >
            Присоединиться
          </button>
        </>
      )}
      {c.error && <p role="alert">{c.error}</p>}
    </div>
  );
}
function Menu({
  c,
  help,
  settings,
}: {
  c: Controller;
  help: () => void;
  settings: () => void;
}) {
  const [page, open] = useState("");
  const [city, setCity] = useState(false);
  const mapButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (location.hash === "#city")
      history.replaceState(history.state, "", location.pathname + location.search);
  }, []);
  function exitCity() {
    setCity(false);
    requestAnimationFrame(() => mapButton.current?.focus());
  }
  const [mode, setMode] = useState(false),
    [who, setWho] = useState(0);
  return (
    <main className="menu">
      {city && (
        <City open={open} page={page} settings={settings} close={exitCity} />
      )}
      {!city && c.prefs.rain && (
        <div className="rain" aria-hidden="true">
          {Array.from({ length: 65 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 29) % 113) + "%",
                animationDuration: 0.68 + (i % 8) * 0.09 + "s",
                animationDelay: -i * 0.13 + "s",
              }}
            />
          ))}
        </div>
      )}
      <button className="profile" onClick={() => open("Профиль")}>
        <Face id={c.prefs.avatar} />
        <span>
          {c.prefs.name || "Игрок"}
          <small>Уровень {progress(c.list).level}</small>
        </span>
      </button>
      <button className="icon gear" aria-label="Настройки" onClick={settings}>
        <Settings />
      </button>
      {(page || c.room) && (
        <Modal
          title={c.room ? "Комната" : page}
          close={() => {
            if (c.room) c.leave();
            open("");
            c.setError("");
          }}
        >
          {c.room || page === "Игра с друзьями" ? (
            <RoomPanel c={c} />
          ) : page === "Все локации" ? (
            <Directory open={open} />
          ) : page === "Клуб игроков" ? (
            <League c={c} />
          ) : page === "Профиль" ? (
            <Profile c={c} />
          ) : page === "Обучение" ? (
            <Rules />
          ) : (
            <Scenario
              c={c}
              page={page}
              open={open}
              options={<Options c={c} />}
            />
          )}
        </Modal>
      )}
      <button className="clubhouse" onClick={() => open("Клуб игроков")}>
        <Users size={18} />
        Клуб игроков
      </button>
      <div className="frame">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} />
        ))}
      </div>
      <section className="intro">
        <div className="crest">
          <i />
          <img src="/hat.svg" alt="" />
          <i />
        </div>
        <h1>AI Mafia</h1>
        <div className="tagline">Социальный детектив</div>
        <div className="controls">
          <button
            className="selector"
            aria-label={c.ai ? "Режим ИИ" : "Деморежим"}
            disabled={c.busy}
            onClick={() => setMode(true)}
          >
            {c.ai ? <Sparkles /> : <Cpu />}
            <span>
              {c.ai ? "Режим ИИ" : "Деморежим"} · {c.prefs.size} мест
            </span>
            <ChevronDown />
          </button>
          <button
            className="primary start"
            disabled={c.busy}
            onClick={() => c.act({ type: "start" })}
          >
            <Play size={19} fill="currentColor" />
            {c.busy ? "Раздаём роли…" : "Начать игру"}
          </button>
          {c.save && (
            <button
              className="resume"
              disabled={c.busy}
              onClick={() => c.act({ type: "resume" })}
            >
              Продолжить · {c.save.title}
            </button>
          )}
          <div className="paths">
            <button ref={mapButton} onClick={() => setCity(true)}>
              <CityMap />
              Город
            </button>
            <button onClick={() => open("Варианты игры")}>
              <Layers />
              Режимы
            </button>
          </div>
          <div className="links">
            <button className="help" onClick={() => open("Игра с друзьями")}>
              <UsersRound size={20} />С друзьями
            </button>
            <button className="help" onClick={help}>
              <BookOpen size={20} />
              Как играть
            </button>
          </div>
          {c.error && <small role="alert">{c.error}</small>}
        </div>
        <div className="cast">
          <div className="ornament">За вашим столом</div>
          <div className="faces">
            {ids.slice(1).map((id) => (
              <button
                aria-label={names[id]}
                title={names[id]}
                key={id}
                onClick={() => setWho(id)}
              >
                <Face id={id} />
              </button>
            ))}
          </div>
        </div>
      </section>
      {mode && (
        <Modal title="Режим игры" close={() => setMode(false)}>
          {[false, true].map((ai) => (
            <button
              key={String(ai)}
              className="option"
              disabled={ai && !c.available}
              onClick={() => {
                c.setAI(ai);
                setMode(false);
              }}
            >
              {ai ? <Sparkles /> : <Cpu />}
              <span>
                {ai ? "Режим ИИ" : "Деморежим"}
                <small>
                  {ai
                    ? c.available
                      ? "Реплики и решения через OpenAI. Чат отправляется модели."
                      : c.available === undefined
                        ? "Проверяем подключение…"
                        : "Нужен API-ключ на сервере"
                    : "Локальные боты. Ключ не нужен."}
                </small>
              </span>
              {ai === c.ai && <Check />}
            </button>
          ))}
        </Modal>
      )}
      {!!who && (
        <Modal title="Досье" close={() => setWho(0)}>
          <div className="dossier">
            <Face id={who} />
            <h2>{names[who]}</h2>
            {styles[who]}
            <p>
              «
              {
                [
                  "",
                  "Сначала послушаем остальных.",
                  "Ближе к делу. Кого подозреваешь?",
                  "У всех алиби. Как удобно.",
                  "Ты уже дважды сменил версию.",
                  "Я знаю, кто это! Дайте слово!",
                  "Давайте разберёмся вместе.",
                ][who]
              }
              »
            </p>
          </div>
        </Modal>
      )}
    </main>
  );
}
function History({ g }: { g: View }) {
  const names = g.players.map((p) => p.name);
  return (
    <>
      {!g.history.length && <p>Голосований пока не было.</p>}
      {g.history.map(({ votes, out, reason }, d) => (
        <details key={d} open={d === g.history.length - 1}>
          <summary>
            День {d + 1} ·{" "}
            {reason || (out === null ? "Ничья" : "Выбывает: " + names[out])}
          </summary>
          <Chart votes={votes} g={g} />
          <div className="votes">
            {votes.map(([id, x]) => (
              <div key={id}>
                {names[id]} → {names[x]}
              </div>
            ))}
          </div>
        </details>
      ))}
    </>
  );
}
function roleIcon(role: Role) {
  return mafia(role) ? (
    <VenetianMask />
  ) : role === doc || role === guard ? (
    <ShieldPlus />
  ) : role === cop ? (
    <Search />
  ) : (
    <UserRound />
  );
}
function Result({ g, c }: { g: View; c: Controller }) {
  const { record, message, action, options } = continuation(g, c.list);
  return (
    <main className="result">
      <div className="panel">
        <div className="ornament">Итоги партии</div>
        <h2>
          {g.winner === mob ? "Победила мафия" : "Победили мирные жители"}
        </h2>
        <p>{g.chat.filter((x) => x.id === -1 && !x.secret).at(-1)?.text}</p>
        {g.chat.at(-1)?.secret && <p>{g.chat.at(-1)?.text}</p>}
        {g.reveal?.map((r, id) => (
          <div className="row" key={id}>
            <Face id={g.players[id].avatar} />
            {g.players[id].name}
            {!g.alive.includes(id) && <Skull size={15} aria-label="Выбыл" />}
            <span className={mafia(r) ? "red" : ""}>{r}</span>
          </div>
        ))}
        <p>{modes[g.config.mode ?? 0]}</p>
        {message && <p>{message}</p>}
        <h3>Ваши решения</h3>
        <p>
          {record.count
            ? "Голоса против другой команды: " +
              record.correct +
              " из " +
              record.count +
              "."
            : "Вы не голосовали."}{" "}
          {record.mistakes.join(" ")}
        </p>
        <h3>История голосований</h3>
        <History g={g} />
      </div>
      <div className="again">
        {!c.room && (
          <button
            className="primary"
            onClick={() => c.act({ type: "start", options })}
            disabled={c.busy}
          >
            {action}
          </button>
        )}
        <button onClick={c.leave} disabled={c.busy}>
          В меню
        </button>
        {c.error}
      </div>
    </main>
  );
}
function Board({
  g,
  c,
  help,
  settings,
}: {
  g: View;
  c: Controller;
  help: () => void;
  settings: () => void;
}) {
  const [selected, select] = useState<number>(),
    [second, setSecond] = useState<number>(),
    [text, setText] = useState(""),
    [popup, setPopup] = useState("");
  const names = g.players.map((p) => p.name),
    log = useRef<HTMLDivElement>(null);
  const day = g.phase === "day",
    night = g.phase === "night",
    live = g.alive.includes(g.me),
    choose = !!g.targets.length;
  const duo =
      night &&
      choose &&
      (g.role === press || g.role === don || g.role === illusion),
    secret =
      night &&
      live &&
      mafia(g.role) &&
      g.config.mode !== 4 &&
      g.partners.some((i) => g.alive.includes(i));
  const action = g.waiting
    ? "Ход принят"
    : !live
      ? "Вы выбыли"
      : day
        ? "Обсудите подозрения"
        : !night
          ? "Кого исключить?"
          : duo
            ? g.role === don
              ? selected === undefined
                ? "Цель мафии"
                : "Кто комиссар?"
              : selected === undefined
                ? "Первая цель"
                : "Вторая цель"
            : mafia(g.role)
              ? "Выберите цель"
              : g.role === doc || g.role === guard || g.role === law
                ? "Кого защитить?"
                : choose
                  ? "Кого проверить?"
                  : "Город засыпает";
  const submit = g.waiting
    ? "Ждём игроков"
    : day
      ? "К голосованию"
      : !choose
        ? night
          ? "До утра"
          : "Смотреть голоса"
        : !night
          ? "Голосовать"
          : g.role === cop
            ? "Проверить"
            : "Подтвердить";
  const voice = useVoice(c.room, !!c.room && live && day);
  const [count, show] = useState(
    g.day > 1 || g.chat.length > 5 ? g.chat.length : 0,
  );
  const target = g.chat.length;
  const shown = c.prefs.speed ? Math.min(target, count) : target;
  useEffect(() => {
    if (shown >= target) return;
    const line = g.chat[shown];
    const timer = setTimeout(
      () => show(shown + 1),
      line.id < 0 || g.humans.includes(line.id) ? 0 : c.prefs.speed,
    );
    return () => clearTimeout(timer);
  }, [shown, target, c.prefs.speed]);
  useEffect(() => {
    const el = log.current!;
    el.scrollTop = el.scrollHeight;
  }, [shown, c.busy, g.phase]);
  useEffect(() => {
    select(undefined);
    setSecond(undefined);
    setText("");
  }, [g.round]);
  const mark = (id: number) =>
    c.note({
      ...c.notes,
      marks: c.notes.marks.includes(id)
        ? c.notes.marks.filter((x) => x !== id)
        : [...c.notes.marks, id],
    });
  const [spatial, setSpatial] = useState(true);
  function pick(id: number) {
    if (
      c.busy ||
      g.waiting ||
      (!g.targets.includes(id) && (!day || id === g.me))
    )
      return;

    if (day) {
      mark(id);
      return;
    }
    if (duo && selected !== undefined && second === undefined) {
      if (id === selected && g.role !== don) select(undefined);
      else setSecond(id);
    } else {
      select(id);
      setSecond(undefined);
    }
  }
  const messaging = (day && live && !g.quiet) || secret || g.last;
  const typing =
    shown < target &&
    g.chat[shown].id >= 0 &&
    !g.humans.includes(g.chat[shown].id);
  return (
    <main
      className={
        "board " + (spatial ? "spatial " : "") + (night ? "night" : "")
      }
    >
      <header>
        <button
          className="icon"
          disabled={c.busy}
          aria-label="В меню"
          onClick={() => setPopup("Выйти из партии?")}
        >
          <LogOut />
        </button>
        <b>AI Mafia</b>
        <button
          className="icon changeView"
          onClick={() => setSpatial(!spatial)}
          aria-label={spatial ? "Показать карточки" : "Открыть 3D-зал"}
        >
          {spatial ? <PanelsTopLeft /> : <Box />}
        </button>
        <div key={g.round} className="phase">
          {night ? <Moon /> : day ? <Sun /> : <Vote />}
          {night ? "Ночь" : "День"} {g.day}
          <em />
          {night
            ? "Ход ролей"
            : day
              ? g.deadline
                ? c.seconds + " сек."
                : "Обсуждение"
              : "Голосование"}
        </div>
        <button
          className="icon"
          aria-label="История голосований"
          onClick={() => setPopup("Блокнот")}
        >
          <NotebookPen />
        </button>
        <button className="icon" aria-label="Как играть" onClick={help}>
          <BookOpen />
        </button>
      </header>
      {spatial && (
        <Suspense fallback={<div className="hall loading">Открываем зал…</div>}>
          <ThreeClub
            g={g}
            speaker={g.chat[shown - 1]?.id ?? -1}
            selected={[selected, second].filter(
              (id): id is number => id !== undefined,
            )}
            marks={c.notes.marks}
            choose={pick}
          />
        </Suspense>
      )}
      <div className={"players " + (names.length > 7 ? "wide" : "")}>
        {names.map((name, id) => {
          const alive = g.alive.includes(id),
            ok = g.targets.includes(id),
            picked = selected === id || second === id;
          return (
            <button
              key={id}
              title={day ? "Отметить подозрение" : name}
              className={
                "player " +
                (id === g.chat[shown - 1]?.id ? "speaking " : "") +
                (!alive ? "dead " : "") +
                (picked ? "picked" : "")
              }
              disabled={c.busy || (!ok && (!day || id === g.me)) || g.waiting}
              aria-pressed={day ? c.notes.marks.includes(id) : picked}
              style={{ animationDelay: id * 35 + "ms" }}
              onClick={() => pick(id)}
            >
              <Face id={g.players[id].avatar} />
              <span>{id === g.me ? "Вы" : name}</span>
              {!alive ? (
                <Skull aria-label="Выбыл" />
              ) : picked ? (
                <Check />
              ) : c.notes.marks.includes(id) ? (
                <Bookmark fill="currentColor" aria-label="Подозрение" />
              ) : g.partners.includes(id) ? (
                <Handshake aria-label="Напарник" />
              ) : null}
            </button>
          );
        })}
      </div>
      <section className="panel chat">
        <h3>
          {secret ? (
            <span>
              <LockKeyhole size={16} />
              Чат мафии
            </span>
          ) : g.last ? (
            "Последнее слово"
          ) : (
            "Общий чат"
          )}
          {c.room && day && live && (
            <button
              className="micro"
              onClick={voice.toggle}
              aria-label={
                voice.mic ? "Выключить микрофон" : "Включить микрофон"
              }
            >
              {voice.mic ? <Mic /> : <MicOff />}
              {voice.status}
            </button>
          )}
          <span>
            <Users size={16} />
            {g.alive.length} из {names.length}
          </span>
        </h3>
        <div ref={log} role="log" className="log">
          {g.chat.slice(0, shown).map(({ id, text, secret }, i) =>
            id < 0 ? (
              <div key={i} className={"event " + (secret ? "secret" : "")}>
                {secret && <LockKeyhole size={14} />} {text}
              </div>
            ) : (
              <div className={"line " + (secret ? "secret" : "")} key={i}>
                <Face id={g.players[id].avatar} />
                <div>
                  <strong>
                    {id === g.me ? "Вы" : names[id]}
                    {secret && <LockKeyhole size={14} />}
                  </strong>
                  <p>{text}</p>
                </div>
              </div>
            ),
          )}
          {typing ? (
            <div className="event typing">
              {names[g.chat[shown].id]} печатает…
            </div>
          ) : (
            c.busy && <div className="event">Участники думают…</div>
          )}
        </div>
        {day && live && g.quiet && (
          <div className="event">Все высказались. Пора голосовать.</div>
        )}
        {messaging && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                text.trim() &&
                (await c.act({
                  type: g.last ? "last" : secret ? "whisper" : "say",
                  text,
                }))
              )
                setText("");
            }}
          >
            <input
              maxLength={220}
              readOnly={c.busy}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Сообщение"
              placeholder={
                g.last
                  ? "Ваше последнее слово…"
                  : secret
                    ? "Только для мафии…"
                    : "Напишите сообщение…"
              }
            />
            <button
              className="primary"
              aria-label="Отправить"
              disabled={c.busy || !text.trim()}
            >
              <Send size={19} />
            </button>
          </form>
        )}
      </section>
      <aside>
        <div className="panel role">
          {roleIcon(g.role)}
          <div>
            <small>Ваша роль</small>
            <h2>{g.role}</h2>
          </div>
          <p>
            {g.partners.length
              ? "С вами: " + g.partners.map((i) => names[i]).join(", ")
              : tips[g.role]}
          </p>
        </div>
        <div className="panel action">
          <h3>{action}</h3>
          <p>
            {g.waiting
              ? "Остальные участники делают ход."
              : !live
                ? "Вы можете досмотреть партию."
                : day
                  ? "Нажмите на портрет, чтобы отметить подозреваемого."
                  : choose
                    ? selected === undefined
                      ? "Нажмите на карточку участника."
                      : "Ваш выбор: " +
                        names[selected] +
                        (second !== undefined ? " / " + names[second] : "")
                    : "Утром вы узнаете итоги ночи."}
          </p>
          <button
            className="primary"
            disabled={
              c.busy ||
              g.waiting ||
              (choose && selected === undefined) ||
              (duo && second === undefined)
            }
            onClick={async () => {
              show(target);
              await c.act(
                day
                  ? { type: "vote" }
                  : choose
                    ? { type: "act", target: selected, second }
                    : { type: "next" },
              );
            }}
          >
            {submit}
            {!g.waiting && selected !== undefined && choose && !duo
              ? " · " + names[selected]
              : ""}
            <ArrowRight size={18} />
          </button>
          {g.canCancel && !g.waiting && (
            <button
              className="restart"
              onClick={() => c.act({ type: "cancel" })}
            >
              Отменить голосование
            </button>
          )}
          {!live && !c.room && (
            <button
              className="restart"
              disabled={c.busy}
              onClick={() => c.act({ type: "start" })}
            >
              Новая игра
            </button>
          )}
        </div>
      </aside>
      {popup && (
        <Modal title={popup} close={() => setPopup("")}>
          {popup === "Блокнот" ? (
            <>
              <small>Видно только вам</small>
              <p>{tips[g.role]}</p>
              <textarea
                aria-label="Личные заметки"
                placeholder="Запишите ваши наблюдения…"
                value={c.notes.text}
                maxLength={4000}
                onChange={(e) => c.note({ ...c.notes, text: e.target.value })}
              />
              <div className="marks">
                {names.map(
                  (n, id) =>
                    id !== g.me && (
                      <button
                        key={id}
                        aria-pressed={c.notes.marks.includes(id)}
                        onClick={() => mark(id)}
                      >
                        <Bookmark size={15} />
                        {n}
                      </button>
                    ),
                )}
              </div>
              <Links c={c} g={g} />
              <NewspaperPanel g={g} />
              <h3>История голосований</h3>
              <History g={g} />
              {g.chat
                .filter((l) => l.secret && l.id === -1)
                .map((l, i) => (
                  <p key={i}>{l.text}</p>
                ))}
              <button
                className="option"
                onClick={() => {
                  setPopup("");
                  settings();
                }}
              >
                <Settings />
                Настройки
              </button>
              <button
                className="option"
                onClick={() => {
                  setPopup("");
                  help();
                }}
              >
                <BookOpen />
                Как играть
              </button>
            </>
          ) : (
            <>
              <p>
                {c.room
                  ? "Ваше место займёт бот."
                  : "Партию можно продолжить из меню до старта новой игры."}
              </p>
              <button className="primary" onClick={c.leave}>
                Выйти в меню
              </button>
            </>
          )}
        </Modal>
      )}
      {c.error && (
        <div className="notice" role="alert">
          {c.error}
        </div>
      )}
    </main>
  );
}
function App() {
  const c = useGame(),
    g = c.game;
  const [rules, setRules] = useState(false),
    [sound, setSound] = useState(false);
  const [prefs, open] = useState(false);
  const toggle = () => {
    if (!sound) unlock();
    setSound(!sound);
  };
  useSound(sound, c.prefs, g);
  useEffect(() => {
    const v = window.visualViewport;
    function size() {
      document.documentElement.style.setProperty(
        "--height",
        (v?.height ?? innerHeight) + "px",
      );
      document.documentElement.style.setProperty(
        "--offset",
        (v?.offsetTop ?? 0) + "px",
      );
    }
    size();
    v?.addEventListener("resize", size);
    v?.addEventListener("scroll", size);
    return () => {
      v?.removeEventListener("resize", size);
      v?.removeEventListener("scroll", size);
    };
  }, []);
  const help = () => setRules(true);
  return (
    <>
      <button
        className={"icon sound " + (g && !g.winner ? "ingame" : "")}
        aria-label={sound ? "Выключить звук" : "Включить звук"}
        aria-pressed={sound}
        onClick={toggle}
      >
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      {!g ? (
        <Menu c={c} help={help} settings={() => open(true)} />
      ) : g.winner ? (
        <Result c={c} g={g} />
      ) : (
        <Board
          key={g.key}
          g={g}
          c={c}
          help={help}
          settings={() => open(true)}
        />
      )}
      {prefs && (
        <Modal title="Настройки" close={() => open(false)}>
          <Preferences c={c} on={sound} toggle={toggle} />
        </Modal>
      )}
      {rules && (
        <Modal title="Как играть" close={() => setRules(false)}>
          <Rules />
        </Modal>
      )}
      {g?.fallback && (
        <div className="notice" key={g.chat.length} role="status">
          ИИ недоступен. Ход сделан по правилам деморежима.
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("/sw.js").catch(() => {});
