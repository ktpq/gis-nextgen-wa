import { provinceForBoundary } from './province-boundary';

describe('GISTDA province mapping', () => {
  it('maps the official Bueng Kan code to the backend reference without changing its stored code', () => {
    expect(provinceForBoundary('38', 'จังหวัดบึงกาฬ')).toMatchObject({
      id: 77,
      code: '97',
      name: 'บึงกาฬ',
    });
  });

  it('accepts verified code/name pairs including Bangkok without a province prefix', () => {
    expect(provinceForBoundary('10', 'กรุงเทพมหานคร')?.id).toBe(1);
    expect(provinceForBoundary('50', 'จังหวัดเชียงใหม่')?.id).toBe(3);
  });

  it('rejects unknown codes and mismatched province names instead of assigning report counts to the wrong polygon', () => {
    expect(provinceForBoundary('99', 'จังหวัดบึงกาฬ')).toBeUndefined();
    expect(provinceForBoundary('10', 'จังหวัดเชียงใหม่')).toBeUndefined();
    expect(provinceForBoundary('38', 'จังหวัดหนองคาย')).toBeUndefined();
  });
});
