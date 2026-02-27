
import { ExperimentResult } from './lab-types';

export function processInteraction(items: string[]): ExperimentResult {
  const sorted = [...new Set(items)].sort();
  
  // --- CHEMISTRY ---
  if (sorted.includes('Sodium') && sorted.includes('Water')) {
    return {
      status: 'explosion',
      safe: false,
      color: '#FF4C29',
      message: 'VIOLENT REACTION: Sodium reacted with water to release hydrogen gas and heat!'
    };
  }
  if (sorted.includes('Hydrochloric Acid') && sorted.includes('Sodium Hydroxide')) {
    return {
      status: 'neutralization',
      safe: true,
      color: '#E2E8F0',
      message: 'Neutralization successful. Sodium Chloride (salt) and Water formed.'
    };
  }
  if (sorted.includes('Copper Sulfate') && sorted.includes('Water')) {
    return {
      status: 'solution',
      safe: true,
      color: '#3DB2FF',
      message: 'Copper Sulfate crystals dissolved into a blue solution.'
    };
  }
  if (sorted.includes('Sodium Hydroxide') && sorted.includes('Phenolphthalein')) {
    return {
      status: 'indicator-change',
      safe: true,
      color: '#FF69B4',
      message: 'Endpoint reached! Phenolphthalein turned pink in basic solution.'
    };
  }

  // --- PHYSICS ---
  if (sorted.includes('Magnet') && sorted.includes('Iron Filings')) {
    return {
      status: 'magnetism',
      safe: true,
      color: '#718096',
      message: 'Magnetic field visualized. Iron filings aligned with the field lines.'
    };
  }
  if (sorted.includes('Prism') && sorted.includes('White Light')) {
    return {
      status: 'refraction',
      safe: true,
      color: '#FFFFFF',
      message: 'Dispersion observed. Light split into a continuous spectrum (rainbow).'
    };
  }
  if (sorted.includes('Pendulum Bob')) {
    return {
      status: 'oscillation',
      safe: true,
      color: '#4A5568',
      message: 'Harmonic motion initiated.'
    };
  }

  // --- ELECTRONICS ---
  if (sorted.includes('LED') && sorted.includes('Battery (9V)') && sorted.includes('Resistor (220Ω)')) {
    return {
      status: 'powered',
      safe: true,
      color: '#FF0000',
      message: 'Circuit complete. The LED is glowing brightly.'
    };
  }
  if (sorted.includes('LED') && sorted.includes('Battery (9V)') && !sorted.includes('Resistor (220Ω)')) {
    return {
      status: 'burnout',
      safe: false,
      color: '#2D3748',
      message: 'FAILURE: LED burnt out due to excessive current. Always use a resistor!'
    };
  }

  return {
    status: 'mixture',
    safe: true,
    message: `Interacted with ${items.length} components. Stability maintained.`
  };
}

export function blendColors(colors: string[]): string {
  if (colors.length === 0) return '#FFFFFF';
  if (colors.length === 1) return colors[0];

  let r = 0, g = 0, b = 0;
  colors.forEach(hex => {
    const cleanHex = hex.startsWith('#') ? hex.slice(1) : hex;
    const bigint = parseInt(cleanHex, 16);
    r += (bigint >> 16) & 255;
    g += (bigint >> 8) & 255;
    b += bigint & 255;
  });

  const count = colors.length;
  const avgR = Math.round(r / count).toString(16).padStart(2, '0');
  const avgG = Math.round(g / count).toString(16).padStart(2, '0');
  const avgB = Math.round(b / count).toString(16).padStart(2, '0');

  return `#${avgR}${avgG}${avgB}`;
}
