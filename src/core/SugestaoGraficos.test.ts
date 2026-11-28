import { describe, expect, it } from 'vitest';
import { Sondagem, sugerirPredefinicao } from './SugestaoGraficos';

describe('sugerirPredefinicao', () => {
  it('desenho por software vai para a baixa, por mais quadros que faça', () => {
    expect(sugerirPredefinicao(60, 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)')).toBe('baixa');
    expect(sugerirPredefinicao(60, 'llvmpipe (LLVM 15.0.7, 256 bits)')).toBe('baixa');
    expect(sugerirPredefinicao(60, 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)')).toBe('baixa');
  });

  it('pelos quadros: baixa, média', () => {
    expect(sugerirPredefinicao(25, 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('baixa');
    expect(sugerirPredefinicao(45, 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('media');
  });

  it('placa dedicada folgada vai para a alta; integrada fica na média', () => {
    expect(sugerirPredefinicao(60, 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('alta');
    expect(sugerirPredefinicao(60, 'ANGLE (AMD, AMD Radeon RX 6700 XT Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('alta');
    expect(sugerirPredefinicao(60, 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('media');
    expect(sugerirPredefinicao(60, 'ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('media');
    expect(sugerirPredefinicao(60, '')).toBe('media');
  });
});

describe('Sondagem', () => {
  it('aquece, conta três segundos e devolve os qps', () => {
    const s = new Sondagem();
    let qps: number | null = null;
    for (let i = 0; i < 1000 && qps === null; i++) qps = s.medir(1 / 50);
    expect(qps).toBeCloseTo(50, 0);
  });

  it('ignora travadas longas', () => {
    const s = new Sondagem();
    for (let i = 0; i < 20; i++) expect(s.medir(1)).toBeNull();
  });
});
