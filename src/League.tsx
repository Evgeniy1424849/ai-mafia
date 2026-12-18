import { useEffect, useState } from "react";
import { send } from "./network.ts";
import type { Controller } from "./useGame.ts";
import type { View } from "./game.ts";
import {
  RefreshCw,
  UserRoundPlus,
  Flag,
  Ban,
  Mail,
  Eye,
  Users,
} from "lucide-react";
type Account = {
  id: number;
  name: string;
  clan: string;
  score: number;
  wins: number;
  games: number;
};
type Data = {
  user?: Account;
  season: string;
  players: Account[];
  relations: { owner: number; other: number; kind: string }[];
  invitations: { owner: number; code: string }[];
  reports: {
    id: number;
    subject: number;
    name: string;
    reason: string;
    banned: number;
  }[];
};
type Table = {
  host: string;
  count: number;
  size: number;
  started: boolean;
  code: string;
};
type Public = Pick<View, "players" | "day" | "phase" | "chat" | "winner">;
function Spectate({ code, close }: { code: string; close: () => void }) {
  const [g, show] = useState<Public>(),
    [error, set] = useState("");
  useEffect(() => {
    const update = () =>
      send("room", { command: "spectate", code })
        .then(show)
        .catch(() => set("Трансляция недоступна"));
    void update();
    const timer = setInterval(update, 1600);
    return () => clearInterval(timer);
  }, [code]);
  return (
    <>
      <button className="option" onClick={close}>
        К столам
      </button>
      <p>Трансляция · {code}</p>
      {error || !g ? (
        <p>{error || "Подключение…"}</p>
      ) : (
        <>
          <h3>
            День {g.day} ·{" "}
            {g.winner ||
              (g.phase === "day"
                ? "Обсуждение"
                : g.phase === "vote"
                  ? "Голосование"
                  : "Ночь")}
          </h3>
          {g.chat.slice(-16).map((l, i) => (
            <p key={i}>
              <b>{g.players[l.id]?.name ?? "Ведущий"}</b> {l.text}
            </p>
          ))}
        </>
      )}
    </>
  );
}
export function League({
  c,
  lobby = false,
}: {
  c: Controller;
  lobby?: boolean;
}) {
  const [data, save] = useState<Data>(),
    [name, set] = useState(""),
    [pass, password] = useState(""),
    [clan, team] = useState(""),
    [error, alert] = useState(""),
    [busy, wait] = useState(false),
    [tables, refresh] = useState<Table[]>([]),
    [watch, view] = useState(""),
    [tab, select] = useState("Столы"),
    [signup, register] = useState(false),
    [reason, report] = useState(""),
    [target, pick] = useState(0);
  async function update(command = "info", id?: number, value?: string) {
    wait(true);
    alert("");
    try {
      const auth = command === "login" || command === "register";
      const r = await send("league", {
        command,
        target: id,
        value,
        ...(auth ? { name, password: pass } : {}),
      });
      save(r);
      team(r.user?.clan ?? "");
      if (auth) {
        password("");
        c.update({ name: r.user.name });
      }
      if (command === "invite") alert("Приглашение отправлено");
      if (command === "report") {
        alert("Жалоба принята");
        pick(0);
        report("");
      }
      if (!lobby && (r.user || command === "info"))
        refresh((await send("room", { command: "list" })).tables);
    } catch (e) {
      alert(
        e instanceof Error && /[а-я]/i.test(e.message)
          ? e.message
          : "Сервер клуба недоступен",
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void update();
  }, []);
  if (!data) return <p>{error || "Загрузка…"}</p>;
  const user = data.user;
  if (!user && lobby) return null;
  if (!user)
    return (
      <div className="fields">
        <p>
          Создайте отдельное игровое имя. Аккаунт действует только на этом
          сервере.
        </p>
        <label>
          Имя
          <input
            value={name}
            maxLength={14}
            autoComplete="username"
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          Пароль
          <input
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            maxLength={128}
            value={pass}
            onChange={(e) => password(e.target.value)}
          />
        </label>
        <small>
          Имя от 3 букв или цифр. Придумайте отдельный пароль от 10 знаков.
        </small>
        <button
          className="primary"
          disabled={busy || !name || !pass}
          onClick={() => update(signup ? "register" : "login")}
        >
          {signup ? "Создать аккаунт" : "Войти"}
        </button>
        <button className="backLink" onClick={() => register(!signup)}>
          {signup ? "Уже есть аккаунт" : "Регистрация"}
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  if (watch) return <Spectate code={watch} close={() => view("")} />;
  const has = (owner: number, other: number, kind = "friend") =>
    data.relations.some(
      (x) => x.owner === owner && x.other === other && x.kind === kind,
    );
  const friends = data.players.filter(
    (x) => has(user.id, x.id) && has(x.id, user.id),
  );
  const clans = [...new Set(data.players.map((p) => p.clan).filter(Boolean))]
    .map((name) => ({
      name,
      wins: data.players
        .filter((p) => p.clan === name)
        .reduce((n, p) => n + p.wins, 0),
    }))
    .sort((a, b) => b.wins - a.wins);
  if (lobby)
    return (
      <>
        {friends.map((p) => (
          <button
            className="option"
            key={p.id}
            disabled={busy}
            onClick={() => update("invite", p.id, c.room?.code)}
          >
            <Mail />
            Пригласить · {p.name}
          </button>
        ))}
        {error && <small>{error}</small>}
      </>
    );
  return (
    <div className="social fields">
      <div className="account">
        <b>
          {user.name} · № {user.id}
        </b>
        <button aria-label="Обновить" onClick={() => update()}>
          <RefreshCw size={18} />
        </button>
        <button onClick={() => update("logout")}>Выйти</button>
      </div>
      <div className="tabs">
        {["Столы", "Рейтинг", "Друзья", "Команды"].map((t) => (
          <button
            aria-pressed={tab === t}
            key={t}
            onClick={() => {
              select(t);
              void update();
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {(error || c.error) && <p role="alert">{error || c.error}</p>}
      {data.invitations.map((v) => (
        <button
          className="option"
          key={v.owner}
          onClick={() => c.connect("join", v.code)}
        >
          <Mail />
          Войти · {data.players.find((p) => p.id === v.owner)?.name}
        </button>
      ))}
      {tab === "Столы" && (
        <>
          <p>
            Открытая партия на 7 мест. Два или больше игроков, свободные места
            займут боты. Зрителям доступен общий чат.
          </p>
          <button
            className="primary"
            disabled={busy || c.busy}
            onClick={() => c.connect("rated")}
          >
            Создать рейтинговый стол
          </button>
          {!tables.length && <small>Свободных столов пока нет.</small>}
          {tables.map((t) => (
            <button
              key={t.code}
              className="option"
              onClick={() =>
                t.started ? view(t.code) : c.connect("join", t.code)
              }
            >
              {t.started ? <Eye /> : <Users />}
              {t.host} · {t.count}/{t.size} · {t.started ? "Смотреть" : "Войти"}
            </button>
          ))}
        </>
      )}
      {tab === "Рейтинг" && (
        <>
          <p>
            Сезон {data.season}. За победу дают 22 очка, за поражение снимают
            14.
          </p>
          {data.players.map((p, i) => (
            <div key={p.id} className="entry">
              <b>
                {i + 1}. {p.name}
              </b>
              <small>
                {p.clan} ·{" "}
                {p.score >= 1150
                  ? "Дон"
                  : p.score >= 1050
                    ? "Сыщик"
                    : "Новичок"}{" "}
                · {p.score}
              </small>
            </div>
          ))}
        </>
      )}
      {tab === "Друзья" && (
        <>
          <p>
            Друзей можно пригласить в комнате. Блокировка запрещает совместную
            игру за одним столом.
          </p>
          {data.players.length === 1 && (
            <small>На сервере пока только вы.</small>
          )}
          {data.players
            .filter((p) => p.id !== user.id)
            .map((p) => {
              const blocked = has(user.id, p.id, "block"),
                mutual = friends.includes(p),
                sent = has(user.id, p.id);
              return (
                <div key={p.id} className="entry">
                  <b>{p.name}</b>
                  {!blocked && (
                    <button
                      disabled={busy}
                      onClick={() => update(sent ? "remove" : "friend", p.id)}
                    >
                      <UserRoundPlus size={15} />
                      {mutual
                        ? "Удалить"
                        : sent
                          ? "Отозвать"
                          : has(p.id, user.id)
                            ? "Принять"
                            : "Добавить"}
                    </button>
                  )}
                  <button
                    aria-label={blocked ? "Разблокировать" : "Блокировать"}
                    onClick={() => update(blocked ? "unblock" : "block", p.id)}
                  >
                    {blocked ? "Вернуть" : <Ban size={16} />}
                  </button>
                  <button aria-label="Пожаловаться" onClick={() => pick(p.id)}>
                    <Flag size={16} />
                  </button>
                </div>
              );
            })}
          {!!target && (
            <>
              <textarea
                maxLength={230}
                value={reason}
                onChange={(e) => report(e.target.value)}
                placeholder="Что произошло?"
              />
              <button
                className="option"
                disabled={!reason.trim()}
                onClick={() => update("report", target, reason)}
              >
                Отправить жалобу
              </button>
            </>
          )}
          {data.reports.map((r) => (
            <div key={r.id}>
              <p>
                {r.name} · {r.reason}
              </p>
              <button
                className="option"
                onClick={() => update(r.banned ? "restore" : "ban", r.subject)}
              >
                {r.banned ? "Снять блокировку" : "Заблокировать аккаунт"}
              </button>
              <button
                className="option"
                onClick={() => update("resolve", r.id)}
              >
                Закрыть жалобу
              </button>
            </div>
          ))}
        </>
      )}
      {tab === "Команды" && (
        <>
          <p>
            Введите общий тег команды. Все её участники учитываются в зачёте по
            числу побед.
          </p>
          <label>
            Тег
            <input
              value={clan}
              maxLength={12}
              onChange={(e) => team(e.target.value)}
            />
          </label>
          <button className="primary" onClick={() => update("clan", 0, clan)}>
            {clan ? "Вступить" : "Покинуть команду"}
          </button>
          {clans.map((t) => (
            <p key={t.name}>
              {t.name} · Побед: {t.wins}
            </p>
          ))}
        </>
      )}
    </div>
  );
}
