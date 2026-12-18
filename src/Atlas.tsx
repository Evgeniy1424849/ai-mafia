import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Map,
  Settings,
} from "lucide-react";
import { places, type Place } from "./landmarks.ts";

const portrait = "(max-aspect-ratio: 1/1)";
function useOrientation() {
  const [tall, set] = useState(() => matchMedia(portrait).matches);
  useEffect(() => {
    const media = matchMedia(portrait);
    const update = () => set(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return tall;
}

function Insignia({ place }: { place: Place }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={place.symbol} />
    </svg>
  );
}
export function Directory({ open }: { open: (v: string) => void }) {
  return (
    <nav className="directory">
      {places.map((p) => (
        <button key={p.page} onClick={() => open(p.page)}>
          <Insignia place={p} />
          <span>
            {p.name}
            <small>{p.page}</small>
          </span>
          <ChevronRight />
        </button>
      ))}
    </nav>
  );
}

function Pennant({
  place,
  active,
  show,
  enter,
}: {
  place: Place;
  active: boolean;
  show: () => void;
  enter: () => void;
}) {
  return (
    <button
      className="pin"
      data-place={place.page}
      aria-label={place.name + ", " + place.page}
      onFocus={(e) => {
        if (e.currentTarget.matches(":focus-visible")) show();
      }}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") show();
      }}
      onClick={enter}
      aria-haspopup="dialog"
    >
      <span className="seal">
        <Insignia place={place} />
      </span>
      <span className="caption">{place.name}</span>
      {active && (
        <span aria-hidden="true" className="brief">
          <strong>{place.page}</strong>
          {place.note}
        </span>
      )}
    </button>
  );
}

type Props = {
  open: (v: string) => void;
  close: () => void;
  page: string;
  settings: () => void;
};
export function City({ open, close, page, settings }: Props) {
  const tall = useOrientation();
  const [hot, highlight] = useState<Place | null>(null);
  const [hidden, hide] = useState(false);
  const [failed, fail] = useState(false);
  const [loaded, ready] = useState(false);
  const region = useRef<HTMLElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const pending = useRef(0);
  const [reduce] = useState(() =>
    matchMedia("(prefers-reduced-motion: reduce)"),
  );
  const variant = tall ? "tall" : "wide";
  const [w, h] = tall ? [941, 1672] : [1672, 941];
  const active = places.find((p) => p.page === page);
  const target = active?.[variant];
  const point = (p: Place) => ({
    left: (p[variant].x * 100) / w + "%",
    top: (p[variant].y * 100) / h + "%",
  });
  useEffect(() => {
    region.current?.focus({ preventScroll: true });
    return () => cancelAnimationFrame(pending.current);
  }, []);
  function move(e: PointerEvent) {
    if (e.pointerType !== "mouse" || pending.current || reduce.matches) return;
    const x = (e.clientX / innerWidth - 0.5) * -10,
      y = (e.clientY / innerHeight - 0.5) * -7;
    pending.current = requestAnimationFrame(() => {
      if (layer.current)
        layer.current.style.transform = "translate(" + x + "px," + y + "px)";
      pending.current = 0;
    });
  }
  function visit(p: Place) {
    hide(false);
    highlight(null);
    open(p.page);
  }
  return (
    <section
      ref={region}
      tabIndex={-1}
      className="district"
      aria-label="Карта города"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !page) {
          if (hidden) hide(false);
          else close();
        }
      }}
      onPointerMove={move}
    >
      <div ref={layer} className="tracking">
        <div
          className="panorama"
          data-focus={!!active}
          style={{
            transformOrigin: target
              ? (target.x * 100) / w + "% " + (target.y * 100) / h + "%"
              : undefined,
          }}
        >
          <picture>
            <source media={portrait} srcSet="/quay.webp" />
            <img
              className="art"
              src="/harbor.webp"
              alt=""
              draggable={false}
              onLoad={() => {
                ready(true);
                fail(false);
              }}
              onError={() => fail(true)}
            />
          </picture>
          <div className="clouds" aria-hidden="true" />
          <div className="ripples" aria-hidden="true" />
          {!hidden && !failed && (
            <>
              <svg
                className="facades"
                aria-hidden="true"
                viewBox={"0 0 " + w + " " + h}
                preserveAspectRatio="none"
              >
                <defs>
                  <radialGradient id="windowLight" cx="50%" cy="64%" r="62%">
                    <stop offset="0" stopColor="#ffe5a1" />
                    <stop offset=".54" stopColor="#ffd392" stopOpacity=".68" />
                    <stop offset="1" stopColor="#ffcd88" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {places.map((p) => (
                  <polygon
                    key={p.name}
                    points={p[variant].outline}
                    data-lit={(active ?? hot) === p}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== "touch") highlight(p);
                    }}
                    onPointerLeave={() => highlight(null)}
                    onClick={() => {
                      region.current?.focus({ preventScroll: true });
                      visit(p);
                    }}
                  />
                ))}
              </svg>
              {places.map((p) => {
                const pos = point(p),
                  selected = p === hot && !page;
                return (
                  <div
                    className={"anchor" + (selected ? " current" : "")}
                    style={pos}
                    key={p.name}
                    data-side={p[variant].x / w > 0.54 ? "left" : "right"}
                    onBlur={() => highlight(null)}
                    onPointerLeave={() => highlight(null)}
                  >
                    <Pennant
                      place={p}
                      active={selected}
                      show={() => highlight(p)}
                      enter={() => visit(p)}
                    />
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
      {!loaded && !failed && (
        <span className="mapStatus" role="status">
          Открываем карту…
        </span>
      )}
      {failed && (
        <button className="mapStatus" onClick={() => open("Все локации")}>
          Карта недоступна. Открыть список мест
        </button>
      )}
      <div className="mapHead">
        <button aria-label="Меню" className="mapBack" onClick={close}>
          <ArrowLeft />
          <span>Меню</span>
        </button>
        <h2>
          <i />
          Ночной город
          <i />
        </h2>
        <button className="mapGear" aria-label="Настройки" onClick={settings}>
          <Settings />
        </button>
      </div>
      <div className="mapFoot">
        <button onClick={() => open("Все локации")}>
          <Map />
          Все локации
        </button>
        <button
          aria-pressed={hidden}
          onClick={() => {
            highlight(null);
            hide(!hidden);
          }}
        >
          {hidden ? <EyeOff /> : <Eye />}
          {hidden ? "Показать метки" : "Скрыть метки"}
        </button>
      </div>
    </section>
  );
}
