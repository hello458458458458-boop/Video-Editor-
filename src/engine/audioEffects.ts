import type { AudioEffectsSettings, AudioEqPreset } from "../types/editor";

export interface EqPresetDefinition {
  id: AudioEqPreset;
  label: string;
  lowGainDb: number;
  midGainDb: number;
  highGainDb: number;
  defaultHighPass: number;
  defaultLowPass: number;
}

export const AUDIO_EQ_PRESETS: EqPresetDefinition[] = [
  { id: "flat", label: "Flat", lowGainDb: 0, midGainDb: 0, highGainDb: 0, defaultHighPass: 20, defaultLowPass: 20000 },
  { id: "voice", label: "Voice", lowGainDb: -2, midGainDb: 4, highGainDb: 3, defaultHighPass: 95, defaultLowPass: 14000 },
  { id: "bass", label: "Bass Boost", lowGainDb: 7, midGainDb: -1, highGainDb: 1, defaultHighPass: 25, defaultLowPass: 18000 },
  { id: "bright", label: "Bright", lowGainDb: -1, midGainDb: 1.5, highGainDb: 6, defaultHighPass: 45, defaultLowPass: 20000 },
  { id: "warm", label: "Warm", lowGainDb: 4, midGainDb: 1, highGainDb: -2.5, defaultHighPass: 30, defaultLowPass: 12000 },
  { id: "radio", label: "Radio", lowGainDb: -10, midGainDb: 5, highGainDb: -8, defaultHighPass: 320, defaultLowPass: 3800 },
];

export function resolveAudioFilterParams(fx?: AudioEffectsSettings): {
  highPassHz: number;
  lowPassHz: number;
  lowGainDb: number;
  midGainDb: number;
  highGainDb: number;
} {
  const preset =
    AUDIO_EQ_PRESETS.find((p) => p.id === (fx?.eqPreset || "flat")) || AUDIO_EQ_PRESETS[0];
  const baseHp = fx?.highPassHz ?? preset.defaultHighPass;
  const highPassHz = fx?.noiseReduction ? Math.max(120, baseHp) : baseHp;
  const lowPassHz = fx?.lowPassHz ?? (fx?.noiseReduction ? Math.min(11500, preset.defaultLowPass) : preset.defaultLowPass);
  return {
    highPassHz: Math.max(20, Math.min(1000, highPassHz)),
    lowPassHz: Math.max(1200, Math.min(20000, lowPassHz)),
    lowGainDb: preset.lowGainDb,
    midGainDb: preset.midGainDb,
    highGainDb: preset.highGainDb,
  };
}

export interface AudioFilterChain {
  highPass: BiquadFilterNode;
  lowShelf: BiquadFilterNode;
  midPeak: BiquadFilterNode;
  highShelf: BiquadFilterNode;
  lowPass: BiquadFilterNode;
  gain: GainNode;
}

export function createAudioFilterChain(
  ctx: AudioContext,
  source: AudioNode,
  destination: AudioNode
): AudioFilterChain {
  const highPass = ctx.createBiquadFilter();
  highPass.type = "highpass";
  highPass.frequency.value = 20;

  const lowShelf = ctx.createBiquadFilter();
  lowShelf.type = "lowshelf";
  lowShelf.frequency.value = 220;
  lowShelf.gain.value = 0;

  const midPeak = ctx.createBiquadFilter();
  midPeak.type = "peaking";
  midPeak.frequency.value = 1800;
  midPeak.Q.value = 1.1;
  midPeak.gain.value = 0;

  const highShelf = ctx.createBiquadFilter();
  highShelf.type = "highshelf";
  highShelf.frequency.value = 4800;
  highShelf.gain.value = 0;

  const lowPass = ctx.createBiquadFilter();
  lowPass.type = "lowpass";
  lowPass.frequency.value = 20000;

  const gain = ctx.createGain();
  gain.gain.value = 0;

  source.connect(highPass);
  highPass.connect(lowShelf);
  lowShelf.connect(midPeak);
  midPeak.connect(highShelf);
  highShelf.connect(lowPass);
  lowPass.connect(gain);
  gain.connect(destination);

  return { highPass, lowShelf, midPeak, highShelf, lowPass, gain };
}

export function applyAudioFilterChain(
  chain: AudioFilterChain,
  ctx: AudioContext,
  fx: AudioEffectsSettings | undefined,
  effectiveGain: number
) {
  const params = resolveAudioFilterParams(fx);
  const t = ctx.currentTime;
  chain.highPass.frequency.setTargetAtTime(params.highPassHz, t, 0.02);
  chain.lowShelf.gain.setTargetAtTime(params.lowGainDb, t, 0.02);
  chain.midPeak.gain.setTargetAtTime(params.midGainDb, t, 0.02);
  chain.highShelf.gain.setTargetAtTime(params.highGainDb, t, 0.02);
  chain.lowPass.frequency.setTargetAtTime(params.lowPassHz, t, 0.02);
  chain.gain.gain.setTargetAtTime(effectiveGain, t, 0.015);
}
