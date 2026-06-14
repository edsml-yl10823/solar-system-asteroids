export interface Asteroid {
  id: string;
  name?: string;
  a: number;      // semi-major axis (AU)
  e: number;      // eccentricity
  i: number;      // inclination (rad)
  node: number;   // longitude of ascending node (rad)
  peri: number;   // argument of perihelion (rad)
  M: number;      // mean anomaly at epoch (rad)
  epoch: number;  // Julian Date
  diameter?: number; // km if known
  H?: number;     // absolute magnitude
}

export interface Planet {
  name: string;
  a: number;
  e: number;
  i: number;
  node: number;
  peri: number;
  M: number;
  epoch: number;
  color: number;
  radius: number; // visual radius
  ring?: { inner: number; outer: number };
}

export interface LodLevel {
  name: string;
  count: number;
  url: string;
  distanceThreshold: number; // camera distance in AU
}

export interface AppState {
  simulationTime: number; // Julian Date
  isPlaying: boolean;
  speed: number; // days per second
  filters: FilterState;
  selectedId: string | null;
}

export interface FilterState {
  aMin: number;
  aMax: number;
  eMin: number;
  eMax: number;
  iMin: number;
  iMax: number;
}
