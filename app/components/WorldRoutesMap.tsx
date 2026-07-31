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
  { name: "США", coordinates: [-74.17, 40.69] as [number, number] },
  { name: "Канада", coordinates: [-63.57, 44.65] as [number, number] },
  { name: "Европа", coordinates: [4.47, 51.92] as [number, number] },
];

const topology = countriesTopologyJson as unknown as Topology<{
  countries: GeometryCollection;
}>;
const mapCountries = feature(topology, topology.objects.countries);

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
  const destinationPoint = projection([destination.lng, destination.lat]);
  const routePaths = SOURCES.map((source) =>
    path({
      type: "LineString",
      coordinates: [source.coordinates, [destination.lng, destination.lat]],
    }),
  );

  return (
    <div className={`${variant}-map-layout`}>
      <div className={`${variant}-map-copy`}>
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
        <a className={`${variant}-outline-button`} href="#lead">
          Получить расчёт
        </a>
      </div>

      <div className={`${variant}-map-canvas`} key={selectedCode}>
        <div className={`${variant}-map-caption`}>
          <span>ТЕКУЩЕЕ НАПРАВЛЕНИЕ</span>
          <strong>{destination.name}</strong>
        </div>
        <svg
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
                d={route ?? ""}
                filter={`url(#${variant}-route-glow)`}
              />
              <path
                className={`route-line route-line-${index + 1}`}
                d={route ?? ""}
                pathLength="1"
              />
              <circle
                className={`route-runner route-runner-${index + 1}`}
                r="3.8"
                style={{ offsetPath: `path('${route ?? ""}')` }}
              />
            </g>
          ))}

          {SOURCES.map((source) => {
            const point = projection(source.coordinates);
            if (!point) return null;
            return (
              <g key={source.name} className="source-point">
                <circle cx={point[0]} cy={point[1]} r="17" />
                <circle cx={point[0]} cy={point[1]} r="5" />
                <text x={point[0] + 13} y={point[1] - 12}>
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
                r="32"
                fill={`url(#${variant}-destination-pulse)`}
              />
              <circle cx={destinationPoint[0]} cy={destinationPoint[1]} r="7" />
              <text x={destinationPoint[0] + 15} y={destinationPoint[1] - 14}>
                {destination.name}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
