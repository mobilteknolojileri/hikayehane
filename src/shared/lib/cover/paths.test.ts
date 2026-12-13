import { arcPath, barPath, wavePath } from './paths';

describe('arcPath', () => {
  it('draws a half circle clockwise from the start angle', () => {
    expect(arcPath({ cx: 50, cy: 50, r: 20, start: 0, end: 180 })).toBe('M70 50A20 20 0 0 1 30 50');
  });

  it('sets the large-arc flag past 180 degrees', () => {
    expect(arcPath({ cx: 0, cy: 0, r: 10, start: -90, end: 180 })).toBe('M0 -10A10 10 0 1 1 -10 0');
  });
});

describe('wavePath', () => {
  const wave = { y: 60, amplitude: 3, wavelength: 40, phase: 0 };

  it('fills from the wave down to the bottom edge', () => {
    const path = wavePath({ ...wave, toward: 'bottom' }, 100, 133);
    expect(path.startsWith('M-40 133L-40 60Q-30 54 -20 60')).toBe(true);
    expect(path.endsWith('L140 133Z')).toBe(true);
  });

  it('fills from the wave up to the top edge', () => {
    const path = wavePath({ ...wave, toward: 'top' }, 100, 133);
    expect(path.startsWith('M-40 0L-40 60')).toBe(true);
    expect(path.endsWith('L140 0Z')).toBe(true);
  });

  it('shifts the wave by its phase', () => {
    expect(wavePath({ ...wave, phase: 0.5, toward: 'bottom' }, 100, 100)).toContain('L-60 60');
  });
});

describe('barPath', () => {
  it('draws a rectangle with rounded corners', () => {
    expect(barPath({ x: 10, y: 20, width: 30, height: 8, radius: 2 })).toBe(
      'M12 20H38A2 2 0 0 1 40 22V26A2 2 0 0 1 38 28H12A2 2 0 0 1 10 26V22A2 2 0 0 1 12 20Z',
    );
  });

  it('caps the radius at half the shorter side, so a pill keeps round ends', () => {
    expect(barPath({ x: 0, y: 0, width: 20, height: 8, radius: 10 })).toBe(
      'M4 0H16A4 4 0 0 1 20 4V4A4 4 0 0 1 16 8H4A4 4 0 0 1 0 4V4A4 4 0 0 1 4 0Z',
    );
  });
});
