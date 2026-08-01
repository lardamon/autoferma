"use client";

import { useMemo, useState } from "react";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesTopologyJson from "world-atlas/countries-110m.json";
import type { CountryOption } from "../page";

type WorldRoutesMapProps = {
  countries: CountryOption[];
  initialCountry: string;
  variant: "desktop" | "mobile";
};

const SOURCES = [
  {
    name: "США",
    coordinates: [-74.17, 40.69] as [number, number],
    label: { dx: -15, dy: 18, anchor: "end" as const },
  },
  {
    name: "Канада",
    coordinates: [-63.57, 44.65] as [number, number],
    label: { dx: 13, dy: -17, anchor: "start" as const },
  },
  {
    name: "Европа",
    coordinates: [4.47, 51.92] as [number, number],
    label: { dx: 14, dy: 20, anchor: "start" as const },
  },
];

const topology = countriesTopologyJson as unknown as Topology<{
  countries: GeometryCollection;
}>;
const mapCountries = feature(topology, topology.objects.countries);
const COMPACT_MAP_NAMES: Record<string, string> = {
  AE: "ОАЭ",
  US: "США",
  CF: "ЦАР",
  CD: "ДР КОНГО",
  FM: "МИКРОНЕЗИЯ",
};

type MapPoint = [number, number];

function createRoutePath(start: MapPoint, end: MapPoint, index: number) {
  const [startX, startY] = start;
  const [endX, endY] = end;
  const deltaX = endX - startX;
  const deltaY = endY - startY;
  const distance = Math.hypot(deltaX, deltaY);

  if (distance < 18) {
    const side = index === 1 ? -1 : 1;
    return [
      `M ${startX.toFixed(2)} ${startY.toFixed(2)}`,
      `C ${(startX + 30 * side).toFixed(2)} ${(startY - 55 - index * 8).toFixed(2)}`,
      `${(endX + 62 * side).toFixed(2)} ${(endY - 28 - index * 8).toFixed(2)}`,
      `${endX.toFixed(2)} ${endY.toFixed(2)}`,
    ].join(" ");
  }

  const laneLift = [0.19, 0.27, 0.13][index] ?? 0.2;
  const lift = Math.min(176, Math.max(38, distance * laneLift + index * 9));
  const controlOneX = startX + deltaX * 0.29;
  const controlTwoX = startX + deltaX * 0.72;
  const controlOneY = startY + deltaY * 0.13 - lift;
  const controlTwoY = startY + deltaY * 0.84 - lift;

  return [
    `M ${startX.toFixed(2)} ${startY.toFixed(2)}`,
    `C ${controlOneX.toFixed(2)} ${controlOneY.toFixed(2)}`,
    `${controlTwoX.toFixed(2)} ${controlTwoY.toFixed(2)}`,
    `${endX.toFixed(2)} ${endY.toFixed(2)}`,
  ].join(" ");
}

export function WorldRoutesMap({
  countries,
  initialCountry,
  variant,
}: WorldRoutesMapProps) {
  const safeInitial = countries.some((country) => country.code === initialCountry)
    ? initialCountry
    : "AE";
  const [selectedCode, setSelectedCode] = useState(safeInitial);

  const projection = useMemo(
    () =>
      geoNaturalEarth1().fitExtent(
        [
          [18, 20],
          [982, 505],
        ],
        { type: "Sphere" },
      ),
    [],
  );
  const path = useMemo(() => geoPath(projection), [projection]);
  const landPath = useMemo(() => path(mapCountries) ?? "", [path]);

  const destination =
    countries.find((country) => country.code === selectedCode) ?? countries[0];
  const mapNameLimit = variant === "mobile" ? 17 : 27;
  const destinationMapName =
    COMPACT_MAP_NAMES[destination.code] ??
    (destination.name.length > mapNameLimit
      ? `${destination.name.slice(0, mapNameLimit - 1)}…`
      : destination.name);
  const destinationPoint = projection([destination.lng, destination.lat]);
  const sourcePoints = SOURCES.map((source) => projection(source.coordinates));
  const routePaths = destinationPoint
    ? sourcePoints.map((sourcePoint, index) =>
        sourcePoint
          ? createRoutePath(sourcePoint as MapPoint, destinationPoint as MapPoint, index)
          : "",
      )
    : [];
  const destinationLabel = destinationPoint
    ? {
        dx: destinationPoint[0] > (variant === "mobile" ? 610 : 760) ? -16 : 16,
        dy: destinationPoint[1] < 105 ? 24 : -17,
        anchor:
          destinationPoint[0] > (variant === "mobile" ? 610 : 760)
            ? ("end" as const)
            : ("start" as const),
      }
    : null;

  return (
    <div className={`${variant}-map-layout`}>
      <div className={`${variant}-map-copy`} data-reveal={variant === "desktop" ? "left" : "up"}>
        <span className="section-kicker">МИРОВАЯ ГЕОГРАФИЯ</span>
        <h2>
          Три рынка.
          <br />Одна точка назначения.
        </h2>
        <p>
          Покупаем автомобили в США, Канаде и Европе. Доставляем туда, где
          находитесь вы.
        </p>
        <label className={`${variant}-country-picker`}>
          <span>Куда доставить автомобиль?</span>
          <select
            value={selectedCode}
            onChange={(event) => setSelectedCode(event.target.value)}
            aria-label="Страна доставки"
          >
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
        </label>
        <a className={`${variant}-outline-button`} href={variant === "desktop" ? "#lead" : "#mobile-lead"}>
          Получить расчёт
        </a>
      </div>

      <div
        className={`${variant}-map-canvas`}
        data-reveal={variant === "desktop" ? "right" : "up"}
      >
        <div className={`${variant}-map-caption`}>
          <span>ТЕКУЩЕЕ НАПРАВЛЕНИЕ</span>
          <strong>{destination.name}</strong>
        </div>
        <svg
          key={selectedCode}
          viewBox="0 0 1000 525"
          role="img"
          aria-label={`Маршруты доставки из США, Канады и Европы в ${destination.name}`}
        >
          <defs>
            <filter id={`${variant}-route-glow`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            <radialGradient id={`${variant}-destination-pulse`}>
              <stop offset="0" stopColor="#f5d6a3" stopOpacity="1" />
              <stop offset="1" stopColor="#c0a170" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path className="map-land" d={landPath} />

          {routePaths.map((route, index) => (
            <g key={`${SOURCES[index].name}-${selectedCode}`}>
              <path
                className="route-glow"
                d={route}
                filter={`url(#${variant}-route-glow)`}
              />
              <path
                className={`route-line route-line-${index + 1}`}
                d={route}
                pathLength="1"
              />
              <circle
                className={`route-runner route-runner-${index + 1}`}
                r="2.7"
              >
                <animateMotion
                  path={route}
                  dur={`${5.2 + index * 0.55}s`}
                  begin={`${index * 1.35}s`}
                  repeatCount="indefinite"
                />
              </circle>
            </g>
          ))}

          {SOURCES.map((source, index) => {
            const point = sourcePoints[index];
            if (!point) return null;
            return (
              <g key={source.name} className="source-point">
                <circle className="source-halo" cx={point[0]} cy={point[1]} r="8">
                  <animate attributeName="r" values="8;21" dur={`${2.8 + index * 0.2}s`} repeatCount="indefinite" />
                  <animate attributeName="opacity" values=".72;0" dur={`${2.8 + index * 0.2}s`} repeatCount="indefinite" />
                </circle>
                <circle className="source-core" cx={point[0]} cy={point[1]} r="4.2" />
                <text
                  x={point[0] + source.label.dx}
                  y={point[1] + source.label.dy}
                  textAnchor={source.label.anchor}
                >
                  {source.name}
                </text>
              </g>
            );
          })}

          {destinationPoint && (
            <g className="destination-point">
              <circle
                className="destination-halo"
                cx={destinationPoint[0]}
                cy={destinationPoint[1]}
                r="12"
                fill={`url(#${variant}-destination-pulse)`}
              >
                <animate attributeName="r" values="12;31" dur="2.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values=".92;0" dur="2.4s" repeatCount="indefinite" />
              </circle>
              <circle className="destination-core" cx={destinationPoint[0]} cy={destinationPoint[1]} r="6.2" />
              <text
                x={destinationPoint[0] + (destinationLabel?.dx ?? 16)}
                y={destinationPoint[1] + (destinationLabel?.dy ?? -17)}
                textAnchor={destinationLabel?.anchor ?? "start"}
              >
                {destinationMapName}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
