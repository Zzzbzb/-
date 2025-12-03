export enum ShapeType {
  HEART = 'HEART',
  FLOWER = 'FLOWER',
  HUAWEI = 'HUAWEI',
  THUMBS_UP = 'THUMBS_UP'
}

export interface ParticleData {
  position: [number, number, number];
  color?: string;
}

export interface InteractionState {
  scale: number;
  dispersion: number;
}

export interface AppState {
  activeShape: ShapeType;
  color: string;
  isStreaming: boolean;
  interaction: InteractionState;
  showUI: boolean;
}