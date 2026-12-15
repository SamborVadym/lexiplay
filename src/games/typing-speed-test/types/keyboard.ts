/** 0 = no mistakes, 3 = the most missed key. */
export type HeatLevel = 0 | 1 | 2 | 3;

export interface KeyHeat {
  key: string;
  count: number;
  level: HeatLevel;
}

/** Key heat laid out by keyboard rows. */
export type KeyHeatRows = readonly (readonly KeyHeat[])[];
