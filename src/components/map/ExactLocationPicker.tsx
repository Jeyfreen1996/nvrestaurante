import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react';
import type { MapTheme } from '../../types/restaurant';
import type { NeighborhoodName } from '../../types/management';
import { detectMontevideoNeighborhood } from '../../data/neighborhoods';
import {
  MAPBOX_VECTOR_STYLES,
  getCartoRasterStyle,
  getMapboxConfig,
} from '../../config/mapbox';

interface GeocodeSuggestion {
  id: string;
  placeName: string;
  shortAddress: string;
  coordinates: [number, number]; // [lng, lat]
  detectedNeighborhood?: NeighborhoodName;
}

interface ExactLocationPickerProps {
  coordinates: [number, number]; // [lng, lat]
  theme: MapTheme;
  logoPreviewUrl?: string;
  monogram: string;
  brandColor: string;
  onChange: (
    coords: [number, number],
    meta?: { address?: string; neighborhood?: NeighborhoodName }
  ) => void;
}

export function ExactLocationPicker({
  coordinates,
  theme,
  logoPreviewUrl,
  monogram,
  brandColor,
  onChange,
}: ExactLocationPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Inicializar mini-mapa interactivo de Mapbox
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const config = getMapboxConfig();
    if (config.isValidPublicToken && config.token) {
      mapboxgl.accessToken = config.token;
    }

    const style = config.isValidPublicToken
      ? MAPBOX_VECTOR_STYLES[theme]
      : getCartoRasterStyle(theme);

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style,
      center: coordinates,
      zoom: 15.6,
      minZoom: 11,
      maxZoom: 19,
      attributionControl: false,
      pitchWithRotate: false,
    });

    mapRef.current = map;

    const pinEl = document.createElement('div');
    pinEl.className = 'exact-picker-marker';
    pinEl.title = 'Arrastrá el logo a la ubicación exacta del local';

    const marker = new mapboxgl.Marker({
      element: pinEl,
      draggable: true,
      anchor: 'center',
    })
      .setLngLat(coordinates)
      .addTo(map);

    markerRef.current = marker;

    marker.on('dragend', () => {
      const lngLat = marker.getLngLat();
      const next: [number, number] = [
        Number(lngLat.lng.toFixed(6)),
        Number(lngLat.lat.toFixed(6)),
      ];
      onChangeRef.current(next);
    });

    map.on('click', (e) => {
      const next: [number, number] = [
        Number(e.lngLat.lng.toFixed(6)),
        Number(e.lngLat.lat.toFixed(6)),
      ];
      marker.setLngLat(next);
      onChangeRef.current(next);
    });

    map.on('error', (evt) => {
      const status = (evt.error as { status?: number } | undefined)?.status;
      if (status === 401 || status === 403) {
        map.setStyle(getCartoRasterStyle(theme));
      }
    });

    return () => {
      marker.remove();
      map.remove();
      markerRef.current = null;
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Actualizar apariencia del marcador con el logo real en vivo
  useEffect(() => {
    const el = markerRef.current?.getElement();
    if (!el) return;
    el.style.backgroundColor = brandColor;
    el.innerHTML = '';

    if (logoPreviewUrl) {
      const img = document.createElement('img');
      img.src = logoPreviewUrl;
      img.alt = 'Logo seleccionado';
      img.className = 'brand-logo-img';
      el.appendChild(img);
    } else {
      const span = document.createElement('span');
      span.textContent = (monogram || 'MV').toUpperCase().slice(0, 2);
      el.appendChild(span);
    }
  }, [logoPreviewUrl, monogram, brandColor]);

  // Sincronizar coordenadas externas (ej. cambio por input o geocodificación)
  useEffect(() => {
    const marker = markerRef.current;
    const map = mapRef.current;
    if (!marker || !map) return;

    const current = marker.getLngLat();
    const moved =
      Math.abs(current.lng - coordinates[0]) > 0.00001 ||
      Math.abs(current.lat - coordinates[1]) > 0.00001;

    if (moved) {
      marker.setLngLat(coordinates);
      map.flyTo({ center: coordinates, zoom: Math.max(map.getZoom(), 16), duration: 520 });
    }
  }, [coordinates]);

  const handleGeocodeSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;

    setSearching(true);
    setSearchError(null);
    setSuggestions([]);

    try {
      const config = getMapboxConfig();
      if (config.isValidPublicToken && config.token) {
        const endpoint = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
          `${trimmed}, Montevideo`
        )}.json?access_token=${encodeURIComponent(
          config.token
        )}&country=uy&proximity=-56.1735,-34.9108&language=es&limit=4`;

        const res = await fetch(endpoint);
        if (res.ok) {
          const json = (await res.json()) as {
            features?: Array<{
              id: string;
              place_name: string;
              text: string;
              address?: string;
              center: [number, number];
            }>;
          };

          const items: GeocodeSuggestion[] = (json.features ?? []).map((f) => ({
            id: f.id,
            placeName: f.place_name,
            shortAddress: f.address ? `${f.text} ${f.address}` : f.text,
            coordinates: [Number(f.center[0].toFixed(6)), Number(f.center[1].toFixed(6))],
            detectedNeighborhood: detectMontevideoNeighborhood(f.place_name),
          }));

          if (items.length === 0) {
            setSearchError('No encontramos esa dirección en Montevideo. Tocá el mapa para fijarla.');
          } else {
            setSuggestions(items);
            // Si hay un resultado muy directo, centrar automáticamente en el primero
            const first = items[0];
            onChange(first.coordinates, {
              address: first.shortAddress,
              neighborhood: first.detectedNeighborhood,
            });
          }
          setSearching(false);
          return;
        }
      }

      // Fallback gratuito con Nominatim si Mapbox Geocoding no está disponible
      const fallbackRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=4&countrycodes=uy&q=${encodeURIComponent(
          `${trimmed}, Montevideo, Uruguay`
        )}`
      );
      if (fallbackRes.ok) {
        const data = (await fallbackRes.json()) as Array<{
          place_id: number;
          display_name: string;
          lon: string;
          lat: string;
        }>;
        const items: GeocodeSuggestion[] = data.map((d) => ({
          id: String(d.place_id),
          placeName: d.display_name,
          shortAddress: d.display_name.split(',').slice(0, 2).join(', '),
          coordinates: [Number(Number(d.lon).toFixed(6)), Number(Number(d.lat).toFixed(6))],
          detectedNeighborhood: detectMontevideoNeighborhood(d.display_name),
        }));
        if (items.length === 0) {
          setSearchError('No encontramos esa dirección. Tocá el mapa para ubicar el pin.');
        } else {
          setSuggestions(items);
          const first = items[0];
          onChange(first.coordinates, {
            address: first.shortAddress,
            neighborhood: first.detectedNeighborhood,
          });
        }
      }
    } catch {
      setSearchError('No pudimos consultar el buscador; podés tocar o arrastrar el pin en el mapa.');
    } finally {
      setSearching(false);
    }
  };

  const handleUseMyGps = () => {
    if (!('geolocation' in navigator)) return;
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        const exact: [number, number] = [
          Number(pos.coords.longitude.toFixed(6)),
          Number(pos.coords.latitude.toFixed(6)),
        ];
        onChange(exact);
      },
      () => {
        setLocatingGps(false);
        setSearchError('No pudimos leer tu GPS. Tocá o arrastrá el pin en el mapa.');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  return (
    <div className="exact-picker-card">
      <div className="exact-picker-toolbar">
        <div className="exact-picker-search">
          <Search size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            type="text"
            className="exact-picker-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleGeocodeSearch();
              }
            }}
            placeholder="Buscar calle y número exacto (ej. Av. Brasil 2750)..."
          />
          <button
            type="button"
            className="btn-sm is-primary"
            style={{ height: 30, padding: '0 10px' }}
            onClick={() => void handleGeocodeSearch()}
            disabled={searching}
          >
            {searching ? <Loader2 size={13} className="spin-icon" /> : 'Ubicar'}
          </button>
        </div>

        <button
          type="button"
          className="btn-sm"
          onClick={handleUseMyGps}
          disabled={locatingGps}
          title="Usar mi ubicación GPS actual"
        >
          <Crosshair size={14} />
          <span>{locatingGps ? 'Ubicando...' : 'Mi GPS'}</span>
        </button>
      </div>

      {suggestions.length > 0 && (
        <div className="exact-picker-suggestions">
          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              className="exact-suggestion-item"
              onClick={() => {
                onChange(item.coordinates, {
                  address: item.shortAddress,
                  neighborhood: item.detectedNeighborhood,
                });
                setSuggestions([]);
                setQuery(item.shortAddress);
              }}
            >
              <MapPin size={13} color="var(--accent)" style={{ flexShrink: 0 }} />
              <span>{item.placeName}</span>
            </button>
          ))}
        </div>
      )}

      {searchError && (
        <div style={{ fontSize: 12, color: 'var(--status-closed)' }}>{searchError}</div>
      )}

      <div className="exact-picker-map-wrap">
        <div ref={mapContainerRef} className="exact-picker-map" />
        <div className="exact-picker-hint">
          Tocá el mapa o arrastrá tu logo hasta la puerta exacta del local
        </div>
      </div>

      <div className="exact-coords-row">
        <div className="field-group">
          <label className="field-label">Latitud exacta</label>
          <input
            type="number"
            step="0.000001"
            className="field-input"
            value={coordinates[1]}
            onChange={(e) => {
              const lat = Number(e.target.value);
              if (!Number.isNaN(lat) && lat >= -90 && lat <= 90) {
                onChange([coordinates[0], lat]);
              }
            }}
          />
        </div>
        <div className="field-group">
          <label className="field-label">Longitud exacta</label>
          <input
            type="number"
            step="0.000001"
            className="field-input"
            value={coordinates[0]}
            onChange={(e) => {
              const lng = Number(e.target.value);
              if (!Number.isNaN(lng) && lng >= -180 && lng <= 180) {
                onChange([lng, coordinates[1]]);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
