export const names = ["Вы", "Лев", "Виктор", "Алиса", "Мира", "Макс", "София"];
export const styles = [
  "",
  "Спокойный",
  "Прямолинейный",
  "Ироничная",
  "Наблюдательная",
  "Импульсивный",
  "Дружелюбная",
];

export const roster = [
  ...names,
  "Оскар",
  "Вера",
  "Яков",
  "Лидия",
  "Борис",
  "Нина",
];
styles.push(
  "Сдержанный",
  "Хитрая",
  "Педантичный",
  "Осторожная",
  "Резкий",
  "Любопытная",
);
export const roles = [
  "Мафия",
  "Комиссар",
  "Доктор",
  "Мирный житель",
  "Дон",
  "Телохранитель",
  "Журналист",
  "Адвокат",
  "Миротворец",
  "Мим",
  "Судья",
  "Агент",
  "Телепат",
  "Шпион",
  "Иллюзионист",
  "Свидетель",
] as const;
export type Role = (typeof roles)[number];
export const [
  mob,
  cop,
  doc,
  town,
  don,
  guard,
  press,
  law,
  peace,
  mime,
  judge,
  agent,
  mind,
  spy,
  illusion,
  witness,
] = roles;
export const mafia = (r: Role) => r === mob || r === don;
export const deck = [mob, mob, cop, doc, town, town, town];
export const tips: Record<Role, string> = {
  [mob]: "Договоритесь с командой о ночной цели.",
  [don]: "Выберите цель мафии и проверьте, кто комиссар.",
  [cop]: "Каждую ночь проверяйте одного участника на связь с мафией.",
  [doc]: "Защитите одного участника на ночь. Можно себя.",
  [town]: "Найдите мафию по репликам и голосам.",
  [guard]: "Защитите другого участника от ночной атаки.",
  [press]: "Узнайте, в одной ли команде два других участника.",
  [law]: "Ночью защитите другого игрока от следующего дневного исключения.",
  [mime]:
    "Выберите игрока. Вы примените его ночной дар к себе или узнаете, есть ли у него активный ход.",
  [judge]: "При дневном голосовании ваш голос учитывается дважды.",
  [agent]: "Проверьте, совершал ли другой игрок активное действие ночью.",
  [mind]: "Выберите игрока и получите подсказку о его роли.",
  [spy]: "Ночью проследите за целью и узнайте, посещала ли её мафия.",
  [illusion]: "Поменяйте местами две цели атаки и защиты на одну ночь.",
  [witness]: "Каждое утро вы получаете улику о составе мафии.",
  [peace]:
    "Один раз за партию можно отменить голосование вместо своего голоса.",
};
export type Person = { name: string; avatar: number };
export const modes = [
  "Классика",
  "Быстрый матч",
  "Скрытые роли",
  "Детектив",
  "Безмолвная ночь",
  "Свои правила",
  "Турнир",
  "Кампания",
  "Задание дня",
];
export const stories = [
  {
    title: "Ключ от отеля",
    intro:
      "Портье исчез. В ящике стола остался ключ с номером 17. Найдите сообщников среди гостей.",
    ending: "Портье оставил в номере конверт с билетом в театр.",
    role: cop,
  },
  {
    title: "Последний сеанс",
    intro:
      "Перед премьерой пропала плёнка. Сравнивайте показания зрителей и найдите тех, кто работает вместе.",
    ending: "На последнем кадре видна часовая башня и двое в тёмных пальто.",
    role: press,
  },
  {
    title: "Удар в полночь",
    intro:
      "Стрелки остановились на 23:59. Проследите, к кому придут люди дона, и спасите город.",
    ending: "Город снова слышит часы. Дело о пропавшем портье закрыто.",
    role: spy,
  },
];
export type Settings = {
  size: number;
  level: number;
  seconds: number;
  mode?: number;
  special?: number[];
  chapter?: number;
};
export function settings(o?: Partial<Settings>): Settings {
  const mode =
    Number.isInteger(o?.mode) && modes[o!.mode!] !== undefined ? o!.mode! : 0;
  const chapter =
    Number.isInteger(o?.chapter) && stories[o!.chapter!] ? o!.chapter! : 0;
  const size =
    mode === 7
      ? [7, 10, 12][chapter]
      : [1, 6, 8].includes(mode)
        ? 7
        : [10, 11, 12].includes(o?.size ?? 0)
          ? o!.size!
          : 7;
  return {
    mode,
    size,
    chapter,
    level:
      mode === 8
        ? new Date().getUTCDay() % 3
        : [0, 1, 2].includes(o?.level ?? -1)
          ? o!.level!
          : 1,
    seconds:
      mode === 1
        ? 30
        : [30, 60, 120, 180].includes(o?.seconds ?? 0)
          ? o!.seconds!
          : 0,
    special: Array.isArray(o?.special)
      ? [
          ...new Set(
            o.special.filter(
              (i) => Number.isInteger(i) && i >= 5 && i < roles.length,
            ),
          ),
        ].slice(0, size - (size === 7 ? 4 : 5))
      : [],
  };
}
export function rolePack(config: Settings) {
  const size = config.size,
    mode = config.mode;
  const core: Role[] =
    size === 7 ? [mob, mob, cop, doc] : [don, mob, mob, cop, doc];
  let extra: Role[] = size === 7 ? [] : [guard, law, press, peace];
  if (mode === 2)
    extra = shuffle(roles.slice(5)).slice(0, size - core.length - 1);
  if (mode === 5) extra = (config.special ?? []).map((i) => roles[i]);
  if (mode === 8) extra = [roles[9 + new Date().getUTCDay()]];
  if (mode === 7 && config.chapter === 2) extra.push(spy);
  return [
    ...core,
    ...extra,
    ...Array<Role>(size - core.length - extra.length).fill(town),
  ];
}
export function person(p?: Partial<Person>): Person {
  return {
    name:
      typeof p?.name === "string"
        ? p.name.trim().slice(0, 14) || "Игрок"
        : "Игрок",
    avatar:
      Number.isInteger(p?.avatar) && Math.abs(p!.avatar!) <= 12
        ? p!.avatar!
        : 0,
  };
}
export type Phase = "day" | "vote" | "night" | "end";
type Line = { id: number; text: string; secret?: boolean; to?: number[] };
type Ballot = {
  votes: [number, number][];
  out: number | null;
  reason?: string;
};
export type Game = {
  roles: Role[];
  alive: number[];
  day: number;
  phase: Phase;
  chat: Line[];
  history: Ballot[];
  checks: Record<number, boolean>;
  winner: string;
  spoken: number;
  fallback: boolean;
  key: string;
  players: Person[];
  humans: number[];
  config: Settings;
  deadline: number;
  word: number | null;
  immune?: number;
  peaceUsed: boolean;
  ready: Record<number, Action>;
  trust: number[][];
  found?: number;
  same: [number, number, boolean][];
  round: number;
};
export type Action = {
  type: "say" | "vote" | "act" | "next" | "cancel" | "last" | "whisper";
  text?: string;
  target?: number;
  second?: number;
};
function shuffle<T>(arr: T[]) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function deal(
  opts?: Settings,
  people: Person[] = [{ name: "Вы", avatar: 0 }],
): Game {
  const config = settings(opts),
    players = people.map(person);
  for (let i = 1; players.length < config.size; i++) {
    if (!players.some((p) => p.name.toLowerCase() === roster[i]?.toLowerCase()))
      players.push({ name: roster[i], avatar: i });
  }
  const roles = shuffle(rolePack(config));
  if ((config.mode === 7 || config.mode === 3) && people.length === 1) {
    const i = roles.indexOf(
      config.mode === 3 ? cop : stories[config.chapter!].role,
    );
    [roles[0], roles[i]] = [roles[i], roles[0]];
  }
  return {
    key: crypto.randomUUID?.() ?? String(Date.now()),
    players,
    config,
    humans: people.map((_, i) => i),
    alive: roles.map((_, i) => i),
    roles,
    day: 1,
    phase: "day",
    chat: [],
    history: [],
    checks: {},
    winner: "",
    spoken: 0,
    fallback: false,
    word: null,
    peaceUsed: false,
    ready: {},
    deadline: 0,
    round: 0,
    same: [],
    trust: roles.map(() => roles.map(() => 0)),
  };
}
function team(g: Game, id: number) {
  return mafia(g.roles[id])
    ? g.roles.flatMap((r, i) => (mafia(r) && i !== id ? [i] : []))
    : [];
}
export function choices(g: Game, id: number) {
  if (!g.alive.includes(id)) return [];
  const others = g.alive.filter((x) => x !== id);
  if (g.phase === "vote") return others;
  if (g.phase !== "night") return [];
  const r = g.roles[id];
  if (mafia(r)) return g.alive.filter((x) => !mafia(g.roles[x]));
  return r === doc
    ? [...g.alive]
    : [cop, guard, law, press, mime, agent, mind, spy, illusion].some(
          (v) => v === r,
        )
      ? others
      : [];
}
function visible(g: Game, id: number) {
  return g.chat
    .filter((x) => !x.secret || x.to?.includes(id))
    .map(({ id, text, secret }) => ({ id, text, secret }));
}
export function view(g: Game, me = 0) {
  const {
    day,
    phase,
    alive,
    history,
    winner,
    fallback,
    config,
    players,
    deadline,
    humans,
    key,
    round,
  } = g;
  const partners = team(g, me);
  return {
    day,
    phase,
    alive,
    history,
    winner,
    fallback,
    config,
    players,
    deadline,
    humans,
    key,
    round,
    me,
    chat: visible(g, me),
    quiet: g.spoken >= 8 && humans.length === 1,
    role: g.roles[me],
    targets: choices(g, me),
    partners,
    partner: partners[0],
    last: g.word === me,
    waiting: !!g.ready[me],
    canCancel:
      g.roles[me] === peace &&
      !g.peaceUsed &&
      phase === "vote" &&
      alive.includes(me),
    reveal: winner ? g.roles : undefined,
  };
}
export type View = ReturnType<typeof view>;
export function perspective(g: Game, id: number) {
  const role = g.roles[id],
    partners = team(g, id);
  return {
    id,
    name: g.players[id].name,
    style: styles[g.players[id].avatar] || styles[1 + (id % 6)],
    role,
    task: tips[role],
    day: g.day,
    phase: g.phase,
    players: g.players.map(({ name }, i) => ({
      id: i,
      name,
      alive: g.alive.includes(i),
    })),
    log: visible(g, id).slice(-40),
    history: g.history.slice(-5),
    checks: role === cop ? g.checks : undefined,
    partner: partners[0],
    partners,
    options: choices(g, id),
    trust: g.trust[id],
    difficulty: g.config.level,
  };
}
export type Brain = (
  info: ReturnType<typeof perspective>,
) => Promise<{ text: string; target: number | null }>;
function mention(g: Game, text: string, id: number) {
  const n = g.players[id].name.toLowerCase();
  return (
    text.toLowerCase().includes(n) ||
    (n === "лев" && /льв/i.test(text.toLowerCase())) ||
    (["алиса", "мира", "софия", "вера", "лидия", "нина"].includes(n) &&
      text.toLowerCase().includes(n.slice(0, -1)))
  );
}
function remember(g: Game, speaker: number, text: string) {
  for (const x of g.alive)
    if (x !== speaker && mention(g, text, x)) {
      const friendly =
        /доверяю|верю|соглас|союз|невинов/i.test(text.toLowerCase()) &&
        !/не вер|не довер/.test(text.toLowerCase());
      g.trust[x][speaker] += friendly ? 3 : -2;
      for (const i of g.alive)
        if (i !== x && i !== speaker)
          g.trust[i][x] +=
            (g.trust[i][speaker] < -2 ? -1 : 1) * (friendly ? 1 : -0.5);
    }
}
function suspect(g: Game, id: number) {
  const role = g.roles[id],
    level = g.config.level;
  function score(x: number) {
    if (mafia(role) && mafia(g.roles[x])) return -1000;
    if (role === cop && x in g.checks) return g.checks[x] ? 1000 : -500;
    const pair =
      role === press ? g.same.find(([a, b]) => a === x || b === x) : undefined;
    const bias = pair ? (pair[2] ? -2 : 2) : 0;
    return (
      Math.random() * [12, 5, 1.5][level] -
      g.trust[id][x] +
      bias +
      g.history.filter((h) => h.votes.some(([v, t]) => v === id && t === x))
        .length
    );
  }
  return g.alive
    .filter((x) => x !== id)
    .map((x) => ({ x, v: score(x) }))
    .sort((a, b) => b.v - a.v)[0].x;
}
function local(g: Game, id: number, reply = false) {
  const x = suspect(g, id),
    n = g.players[x].name;
  const names = g.players.map((p) => p.name),
    voice = g.players[id].avatar > 0 ? g.players[id].avatar : (id % 6) + 1,
    friend = g.alive.find((i) => i !== id && i !== x && g.trust[id][i] >= 3);
  const votes = g.history.at(-1)?.votes;
  const accuser = votes?.find(([a, b]) => b === id && g.alive.includes(a))?.[0];
  const last = g.chat.at(-1);
  if (
    reply &&
    last &&
    g.humans.includes(last.id) &&
    mention(g, last.text, id) &&
    /кого|верси|дума|подозре|кто/i.test(last.text)
  )
    return [
      "",
      "Пока мой кандидат " + n + ". Хочу услышать другие версии.",
      "Скажу прямо. Мой выбор сегодня: " + n + ".",
      "Ставлю на самую невинную улыбку. По-моему, это " + n + ".",
      "Сверяю реплики. Пока в моём списке одно имя: " + n + ".",
      "Да я уже решил! Это " + n + "!",
      "Могу ошибаться, но думаю, это " + n + ".",
    ][voice > 6 ? voice - 6 : voice];
  if (reply && last && g.humans.includes(last.id) && mention(g, last.text, id))
    return [
      "",
      "Я слышу вас. Что именно в моих словах вызвало сомнения?",
      "Да, я Виктор. Обвиняешь меня? Приведи факт.",
      "Моё имя уже прозвучало. Надеюсь, улики тоже на подходе?",
      "Раз речь обо мне, давайте сверим, кто первым назвал моё имя.",
      "Эй, меня рано списывать! Лучше скажи, кому веришь.",
      "Спасибо, что спросили. Я за то, чтобы каждый объяснил свой выбор.",
    ][voice > 6 ? voice - 6 : voice];
  if (g.roles[id] === cop && g.checks[x])
    return (
      "У меня есть основания для подозрений. Мой кандидат сегодня: " + n + "."
    );
  if (accuser !== undefined)
    return accuser
      ? names[accuser] + ", почему вчера голос был против меня?"
      : "Ваш голос вчера был против меня. Почему вы так решили?";
  if (votes && g.spoken === 0)
    return (
      (g.history.at(-1)?.out === null
        ? "Вчера голоса разделились. "
        : "Посмотрим на вчерашние голоса. ") +
      "Кто сегодня готов сменить решение?"
    );
  if (friend !== undefined)
    return (
      names[friend] +
      ", я тебе доверяю. Давай сверим версии. Мой кандидат сегодня " +
      n +
      "."
    );
  if (g.day > 1 && g.config.level === 2 && mafia(g.roles[id]) && g.spoken > 0)
    return (
      "Если верить моей ночной проверке, " +
      n +
      " играет за мафию. Кто со мной?"
    );
  if (voice > 6)
    return [
      "Я послушаю ещё. Пока под вопросом " + n + ".",
      "Кому так выгодно молчать? Думаю, это " + n + ".",
      "Сначала факты. " + n + ", объясни свою позицию.",
      "Не буду спешить. " + n + ", есть алиби?",
      "Хватит тянуть. Мой выбор: " + n + ".",
      "Интересно, что скажет " + n + "?",
    ][voice - 7];
  const lines = [
    [
      "",
      "Не торопимся. Предлагаю каждому назвать того, кому доверяет.",
      "Сразу к делу. Кто готов назвать первого подозреваемого?",
      "Столько честных лиц за столом. И все как на подбор.",
      "Я запомню, кто первым предложит голосовать и кто сразу согласится.",
      "Не люблю эту тишину! У кого уже есть версия?",
      "Давайте начнём с простого. Кто хочет высказаться первым?",
    ],
    [
      "",
      "Пока больше всего вопросов вызывает " + n + ". Послушаем ответ.",
      n + ", есть версия? Скажи прямо.",
      "Моя версия? " + n + ". Но аплодисменты пока отложим.",
      n + ", за чьими словами стоит следить внимательнее?",
      "А если это " + n + "? Давайте проверим эту версию!",
      n + ", мне интересно твоё мнение. Кому ты веришь?",
    ],
    [
      "",
      "Пока у нас только догадки. Я бы сравнил их с голосами.",
      "Мне нужны имена. Общие слова никого не оправдывают.",
      "Какая дружная компания. Даже подозреваем друг друга по очереди.",
      "Заметьте, на прямой вопрос легко ответить встречным.",
      "Стоп! Давайте не будем голосовать за компанию.",
      "Может, дадим слово тем, кого ещё не слышали?",
    ],
  ];
  return lines[g.spoken === 0 && g.day === 1 ? 0 : g.spoken % 2 ? 1 : 2][
    voice > 6 ? voice - 6 : voice
  ];
}
async function ask(g: Game, id: number, brain?: Brain) {
  if (brain && !g.fallback)
    try {
      const a = await brain(perspective(g, id));
      if (
        g.phase === "day" &&
        typeof a.text === "string" &&
        a.text.trim() &&
        a.text.length <= 240
      )
        return a;
      if (
        g.phase !== "day" &&
        a.target !== null &&
        choices(g, id).includes(a.target)
      )
        return a;
    } catch {
      /* Use the local strategy below. */
    }
  if (brain) g.fallback = true;
}
async function talk(g: Game, brain?: Brain, reply = false) {
  if (g.spoken >= 8) return;
  const bots = shuffle(g.alive.filter((i) => !g.humans.includes(i)));
  if (!bots.length) return;
  const text = g.chat.at(-1)?.text ?? "";
  const ids = reply
    ? [
        bots.find((i) => mention(g, text, i)) ??
          bots.find((i) => i !== g.chat.at(-2)?.id) ??
          bots[0],
      ]
    : bots.slice(0, Math.min(3, 8 - g.spoken));
  const answers = await Promise.all(ids.map((id) => ask(g, id, brain)));
  ids.forEach((id, i) => {
    g.chat.push({ id, text: answers[i]?.text.trim() || local(g, id, reply) });
    remember(g, id, g.chat.at(-1)!.text);
    g.spoken++;
  });
}
function event(g: Game, text: string, to?: number[]) {
  g.chat.push({ id: -1, text, secret: !!to, to });
}
function clock(g: Game) {
  g.deadline =
    g.phase === "day" && g.config.seconds
      ? Date.now() + g.config.seconds * 1000
      : 0;
}
export async function start(
  brain?: Brain,
  config?: Settings,
  people?: Person[],
) {
  const g = deal(config, people);
  event(g, "День 1. Город просыпается.");
  if (g.config.mode === 7) event(g, stories[g.config.chapter!].intro);
  if (g.config.mode === 3)
    event(
      g,
      "Дело об исчезнувшем курьере. Вы комиссар. Каждый день сравнивайте улики с результатами проверок.",
    );
  await talk(g, brain);
  clock(g);
  return g;
}
export function tally(votes: [number, number][]) {
  const counts = new Map<number, number>();
  for (const [, x] of votes) counts.set(x, (counts.get(x) ?? 0) + 1);
  const sorted = [...counts].sort((a, b) => b[1] - a[1]);
  return sorted[0][1] === sorted[1]?.[1] ? null : sorted[0][0];
}
function eliminate(g: Game, x: number | null) {
  if (x !== null) g.alive = g.alive.filter((i) => i !== x);
  const m = g.alive.filter((i) => mafia(g.roles[i])).length;
  if (!m || 2 * m >= g.alive.length) {
    g.phase = "end";
    g.winner = m ? mob : "Мирные жители";
    return;
  }
  if (x === null) return;
  if (g.humans.includes(x)) g.word = x;
  else {
    const candidate = suspect(g, x);
    g.chat.push({
      id: x,
      text:
        "Последнее слово. Присмотритесь к тому, как голосует " +
        g.players[candidate].name +
        ".",
    });
  }
}
export function dawn(
  g: Game,
  attack: number,
  protection?: number,
  check?: number,
) {
  const out = attack === protection ? null : attack;
  g.day++;
  event(
    g,
    "День " +
      g.day +
      ". " +
      (out === null
        ? "Этой ночью никто не выбыл"
        : "Ночью город покидает " + g.players[out].name + "."),
  );
  if (check !== undefined) {
    g.checks[check] = mafia(g.roles[check]);
    event(
      g,
      "Проверка: " +
        g.players[check].name +
        (g.checks[check] ? " входит в мафию." : " не входит в мафию."),
      [g.roles.indexOf(cop)],
    );
  }
  g.phase = "day";
  g.spoken = 0;
  eliminate(g, out);
}
async function choose(g: Game, id: number, brain?: Brain) {
  const allowed = choices(g, id);
  if (g.ready[id]?.target !== undefined) return g.ready[id].target!;
  const stalled =
    g.history.length >= 2 && g.history.slice(-2).every((h) => h.out === null);
  if (stalled && !brain && Math.random() < 0.55) {
    const alternatives = allowed.filter(
      (x) => !(mafia(g.roles[id]) && mafia(g.roles[x])),
    );
    if (alternatives.length) return shuffle(alternatives)[0];
  }
  const answer = await ask(g, id, brain);
  if (answer?.target != null && allowed.includes(answer.target))
    return answer.target;
  if (g.phase === "vote") return suspect(g, id);
  if (g.roles[id] === don && g.found !== undefined && allowed.includes(g.found))
    return g.found;
  const fresh = allowed.filter((i) => !(i in g.checks));
  if ((g.roles[id] === doc || g.roles[id] === guard) && g.config.level === 2)
    return shuffle(allowed).sort((a, b) => g.trust[id][b] - g.trust[id][a])[0];
  return shuffle(g.roles[id] === cop && fresh.length ? fresh : allowed)[0];
}
function nightChat(g: Game) {
  const to = g.alive.filter((i) => mafia(g.roles[i]));
  if (g.config.mode === 4 || !to.some((i) => g.humans.includes(i))) return;
  const bot = to.find((i) => !g.humans.includes(i));
  if (bot !== undefined) {
    const x =
      g.roles[bot] === don && g.found !== undefined && g.alive.includes(g.found)
        ? g.found
        : suspect(g, bot);
    g.chat.push({
      id: bot,
      text: "Моя цель на ночь: " + g.players[x].name + ". Как думаешь?",
      secret: true,
      to,
    });
  } else if (to.length === 1) event(g, "Вы остались без напарников.", to);
}
function validText(a: Action) {
  return typeof a.text === "string" && a.text.trim() && a.text.length <= 220;
}
export async function advance(g: Game, a: Action, brain?: Brain, id = 0) {
  if (g.winner || !g.humans.includes(id)) throw Error("Игра недоступна");
  g.fallback = false;
  const alive = g.alive.includes(id),
    r = g.roles[id],
    names = g.players.map((p) => p.name);
  if (a.type === "last" && g.word === id && validText(a)) {
    g.chat.push({ id, text: "Последнее слово. " + a.text!.trim() });
    g.word = null;
    return;
  }
  if (
    a.type === "whisper" &&
    g.config.mode !== 4 &&
    g.phase === "night" &&
    alive &&
    mafia(r) &&
    validText(a)
  ) {
    const to = g.alive.filter((i) => mafia(g.roles[i]));
    g.chat.push({ id, text: a.text!.trim(), secret: true, to });
    const bot = to.find((i) => !g.humans.includes(i));
    if (bot !== undefined) {
      const target = choices(g, id).find((x) => mention(g, a.text!, x));
      g.chat.push({
        id: bot,
        text:
          target !== undefined
            ? "Хорошо. Тогда наша цель: " +
              names[target] +
              ". Подтверди на карточке."
            : "Назови цель по имени, потом выбери её на карточке.",
        secret: true,
        to,
      });
    }
    return;
  }
  if (
    g.phase === "day" &&
    a.type === "say" &&
    (g.spoken < 8 || g.humans.length > 1) &&
    alive &&
    validText(a)
  ) {
    g.chat.push({ id, text: a.text!.trim() });
    remember(g, id, a.text!);
    await talk(g, brain, true);
    return;
  }
  if (g.ready[id]) throw Error("Ход уже принят");
  const allowed = choices(g, id);
  const cancel =
    g.phase === "vote" &&
    a.type === "cancel" &&
    r === peace &&
    alive &&
    !g.peaceUsed;
  if (!cancel) {
    if (g.phase === "day") {
      if (a.type !== "vote") throw Error("Сейчас обсуждение");
    } else if (
      a.type !== (allowed.length ? "act" : "next") ||
      (allowed.length && !allowed.includes(a.target!))
    )
      throw Error("Ход недоступен");
    if (
      g.phase === "night" &&
      allowed.length &&
      (r === press || r === don || r === illusion) &&
      (!allowed.includes(a.second!) || (r !== don && a.second === a.target))
    )
      throw Error("Нужна вторая цель");
  }
  g.ready[id] = {
    type: a.type,
    target: a.type === "act" ? a.target : undefined,
    second: a.second,
  };
  const living = g.humans.filter((i) => g.alive.includes(i));
  if (!cancel && living.some((i) => !g.ready[i])) return;
  g.word = null;
  g.deadline = 0;
  g.round++;
  if (g.phase === "day") {
    g.phase = "vote";
    event(g, "Голосование. Выберите одного участника.");
    g.ready = {};
    return;
  }
  const actor = (role: Role) => g.alive.find((i) => g.roles[i] === role);
  if (g.phase === "vote") {
    const p = actor(peace);
    const stopped =
      cancel ||
      (p !== undefined &&
        !g.humans.includes(p) &&
        !g.peaceUsed &&
        g.day >= 2 &&
        g.history.at(-1)?.votes.some(([, x]) => x === p));
    const votes = stopped
      ? []
      : await Promise.all(
          g.alive.map(async (i): Promise<[number, number]> => [
            i,
            await choose(g, i, brain),
          ]),
        );
    const top = stopped
      ? null
      : tally(votes.flatMap((v) => (g.roles[v[0]] === judge ? [v, v] : [v])));
    const reason = stopped
      ? "Миротворец отменил голосование"
      : top === g.immune
        ? "Адвокат защитил участника " + names[top!]
        : "";
    if (stopped) g.peaceUsed = true;
    const out = reason ? null : top;
    g.history.push({ votes, out, reason });
    if (votes.length)
      event(g, votes.map(([i, x]) => names[i] + " → " + names[x]).join(" · "));
    for (const [v, x] of votes) {
      g.trust[x][v] -= 4;
      for (const [i, y] of votes)
        if (i !== v) g.trust[i][v] += y === x ? 2 : g.trust[i][x] > 2 ? -1 : 0;
    }
    event(
      g,
      reason
        ? reason + "."
        : out === null
          ? "Ничья. Никто не выбывает."
          : "По итогам голосования выбывает " + names[out] + ".",
    );
    g.immune = undefined;
    g.phase = "night";
    eliminate(g, out);
    g.ready = {};
    if (!g.winner) nightChat(g);
    return;
  }
  const gang = g.alive.filter((i) => mafia(g.roles[i]));
  const humans = gang.filter((i) => g.humans.includes(i));
  const leader = humans[0] ?? actor(don) ?? gang[0];
  const orders = humans.map((i): [number, number] => [i, g.ready[i].target!]);
  let attack = orders.length
    ? (tally(orders) ?? orders[0][1])
    : await choose(g, leader, brain);
  const [heal, shield, check, defend, first, swap, mirror, trace, hint, watch] =
    await Promise.all(
      [doc, guard, cop, law, press, illusion, mime, agent, mind, spy].map(
        (role) => {
          const i = actor(role);
          return i === undefined ? undefined : choose(g, i, brain);
        },
      ),
    );
  g.immune = defend;
  const journalist = actor(press),
    boss = actor(don);
  if (journalist !== undefined && first !== undefined) {
    const other =
      g.ready[journalist]?.second ??
      shuffle(choices(g, journalist).filter((x) => x !== first))[0];
    const same = mafia(g.roles[first]) === mafia(g.roles[other]);
    g.same.push([first, other, same]);
    event(
      g,
      names[first] +
        " и " +
        names[other] +
        (same ? " играют за одну команду." : " в разных командах."),
      [journalist],
    );
  }
  if (boss !== undefined) {
    const x = g.ready[boss]?.second ?? shuffle(choices(g, boss))[0];
    const found = g.roles[x] === cop;
    if (found) g.found = x;
    event(g, names[x] + (found ? " служит комиссаром." : " не комиссар."), [
      boss,
    ]);
  }
  let protection = heal,
    cover = shield;
  if (swap !== undefined) {
    const trick = actor(illusion)!;
    const b =
      g.ready[trick]?.second ??
      shuffle(choices(g, trick).filter((x) => x !== swap))[0];
    const switchTarget = (x?: number) => (x === b ? swap : x === swap ? b : x);
    attack = switchTarget(attack)!;
    protection = switchTarget(heal);
    cover = switchTarget(shield);
  }
  const active = (i: number) => choices(g, i).length > 0;
  const extras: [number, string][] = [];
  if (mirror !== undefined) {
    const twin = actor(mime)!;
    const gift = g.roles[mirror];
    if (gift === doc || gift === guard) {
      cover = shield === attack ? shield : twin;
      extras.push([twin, "Вы скопировали защиту и прикрыли себя."]);
    } else if (gift === cop) {
      const x = shuffle(choices(g, twin).filter((i) => i !== mirror))[0];
      extras.push([
        twin,
        "Проверка мима. " +
          names[x] +
          (mafia(g.roles[x]) ? " в мафии." : " играет за город."),
      ]);
    } else
      extras.push([
        twin,
        names[mirror] +
          (active(mirror) ? " совершает ночной ход." : " спит этой ночью."),
      ]);
  }
  if (trace !== undefined)
    extras.push([
      actor(agent)!,
      names[trace] + (active(trace) ? " действует ночью." : " спит."),
    ]);
  if (hint !== undefined) {
    const pair = shuffle([
      g.roles[hint],
      shuffle(roles.filter((r) => r !== g.roles[hint]))[0],
    ]);
    extras.push([
      actor(mind)!,
      names[hint] + ". Возможные роли: " + pair.join(" или ") + ".",
    ]);
  }
  if (watch !== undefined)
    extras.push([
      actor(spy)!,
      names[watch] +
        (watch === attack ? " был целью мафии." : " вне цели мафии."),
    ]);
  const witnessId = actor(witness);
  if (witnessId !== undefined || g.config.mode === 3) {
    const who = witnessId ?? actor(cop);
    const city = g.alive.filter((i) => !mafia(g.roles[i]) && i !== who);
    if (who !== undefined && city.length)
      extras.push([
        who,
        "Улика. Ровно один из этих двоих связан с мафией: " +
          shuffle([names[shuffle(gang)[0]], names[shuffle(city)[0]]]).join(
            ", ",
          ) +
          ".",
      ]);
  }
  g.ready = {};
  dawn(g, attack, cover === attack ? cover : protection, check);
  for (const [who, report] of extras) event(g, report, [who]);

  if (!g.winner) {
    await talk(g, brain);
    clock(g);
  }
}
