import { defaultTokens, TOKEN_NAMES } from './tokens';
import { hexToRgbTriple, toVars } from './to-vars';

describe('hexToRgbTriple', () => {
  it('turns a six-digit hex into an "r g b" triple', () => {
    expect(hexToRgbTriple('#FFFFFF')).toBe('255 255 255');
    expect(hexToRgbTriple('#0e0e0e')).toBe('14 14 14');
    expect(hexToRgbTriple('#C81E1E')).toBe('200 30 30');
  });

  it.each(['FFFFFF', '#FFF', '#FFFFFFFF', '#GGGGGG', '', 'rgb(0, 0, 0)'])(
    'throws on the malformed hex %p',
    (hex) => {
      expect(() => hexToRgbTriple(hex)).toThrow(/hex/i);
    },
  );
});

describe('toVars', () => {
  it('puts every token under --color-<name> as an "r g b" triple', () => {
    const result = toVars(defaultTokens.light);

    expect(Object.keys(result).sort()).toEqual(TOKEN_NAMES.map((name) => `--color-${name}`).sort());
    expect(result['--color-bg']).toBe('255 255 255');
    expect(result['--color-danger']).toBe('200 30 30');
  });

  it('names the token whose hex is malformed', () => {
    const broken = { ...defaultTokens.dark, 'text-muted': '#12' };

    expect(() => toVars(broken)).toThrow(/text-muted/);
  });
});
