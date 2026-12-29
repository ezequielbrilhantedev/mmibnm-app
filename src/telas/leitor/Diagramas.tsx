import { diagramaPiano, diagramaViolao } from '../../core/cifra/diagramas';

/** Braço do violão: 6 cordas, 5 casas; × = não toca, ○ = solta. */
export function DiagramaViolaoSvg({ acorde }: { acorde: string }) {
  const d = diagramaViolao(acorde);
  if (!d) return <SemDiagrama />;
  const tocadas = d.casas.filter((c) => c > 0);
  const base = d.pestana ?? (Math.max(0, ...tocadas) > 4 ? Math.min(...tocadas) : 1);
  const x = (corda: number) => 14 + corda * 14;
  const y = (casa: number) => 22 + (casa - base + 0.5) * 16;
  return (
    <svg viewBox="0 0 98 110" className="h-[110px] w-[98px]" role="img" aria-label={`Violão: ${acorde}`}>
      {base === 1 ? (
        <rect x={x(0) - 1} y={20} width={x(5) - x(0) + 2} height={3} fill="currentColor" />
      ) : (
        <text x={2} y={y(base) + 4} fontSize={10} fill="currentColor" fontWeight={700}>
          {base}
        </text>
      )}
      {[0, 1, 2, 3, 4, 5].map((c) => (
        <line key={`c${c}`} x1={x(c)} x2={x(c)} y1={22} y2={102} stroke="currentColor" strokeOpacity={0.5} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((f) => (
        <line key={`f${f}`} x1={x(0)} x2={x(5)} y1={22 + f * 16} y2={22 + f * 16} stroke="currentColor" strokeOpacity={0.35} />
      ))}
      {d.pestana && (
        <rect
          x={x(d.casas.findIndex((c) => c === d.pestana)) - 5}
          y={y(d.pestana) - 5}
          width={x(5) - x(d.casas.findIndex((c) => c === d.pestana)) + 10}
          height={10}
          rx={5}
          fill="var(--primary)"
        />
      )}
      {d.casas.map((casa, corda) =>
        casa < 0 ? (
          <text key={corda} x={x(corda)} y={14} fontSize={10} textAnchor="middle" fill="currentColor" opacity={0.7}>
            ×
          </text>
        ) : casa === 0 ? (
          <circle key={corda} cx={x(corda)} cy={11} r={3.5} fill="none" stroke="currentColor" strokeOpacity={0.7} />
        ) : (
          <circle key={corda} cx={x(corda)} cy={y(casa)} r={5} fill="var(--primary)" />
        ),
      )}
    </svg>
  );
}

/** Verde que aparece bem na tecla branca e na preta, nos dois temas. */
const MARCADA = '#3f9670';
const BRANCAS = [0, 2, 4, 5, 7, 9, 11];
const PRETAS = [1, 3, 6, 8, 10];

/** Teclado de duas oitavas com as notas do acorde marcadas (baixo primeiro). */
export function DiagramaPianoSvg({ acorde }: { acorde: string }) {
  const d = diagramaPiano(acorde);
  if (!d) return <SemDiagrama />;
  // Coloca as notas subindo a partir da primeira.
  const absolutas: number[] = [];
  for (const t of d.teclas) {
    let n = t;
    while (absolutas.length && n <= absolutas[absolutas.length - 1]!) n += 12;
    absolutas.push(n);
  }
  const desloca = absolutas[0]! >= 12 ? 12 : 0;
  const marcadas = new Set(absolutas.map((n) => n - desloca));
  const largura = 12;
  const brancas = [0, 1].flatMap((o) => BRANCAS.map((s) => s + o * 12));
  const pretas = [0, 1].flatMap((o) => PRETAS.map((s) => s + o * 12));
  const xBranca = (s: number) => brancas.indexOf(s) * largura;
  return (
    <svg viewBox={`0 0 ${brancas.length * largura} 70`} className="h-[70px] w-[168px]" role="img" aria-label={`Piano: ${acorde} (${d.notas.join(', ')})`}>
      {brancas.map((s) => (
        <rect key={s} x={xBranca(s)} y={0} width={largura} height={70} fill={marcadas.has(s) ? MARCADA : '#fff'} stroke="#8C8A84" strokeWidth={0.8} />
      ))}
      {pretas.map((s) => (
        <rect key={s} x={xBranca(s - 1) + largura * 0.65} y={0} width={largura * 0.7} height={42} fill={marcadas.has(s) ? MARCADA : '#1B1F1C'} rx={1.5} />
      ))}
    </svg>
  );
}

function SemDiagrama() {
  return <div className="flex h-[110px] w-[98px] items-center justify-center text-center text-legenda text-texto-2">Sem desenho</div>;
}
