import { useMemo } from 'react';

interface QrMatrixSvgProps {
  value: string;
  size?: number;
  fgColor?: string;
}

export function QrMatrixSvg({
  value,
  size = 180,
  fgColor = '#1E103C',
}: QrMatrixSvgProps) {
  const cells = useMemo(() => {
    const gridSize = 21;
    const matrix: boolean[][] = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => false)
    );

    const drawFinder = (ox: number, oy: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[oy + r][ox + c] = isBorder || isInner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(gridSize - 7, 0);
    drawFinder(0, gridSize - 7);

    // Timing lines
    for (let i = 8; i < gridSize - 8; i++) {
      matrix[6][i] = i % 2 === 0;
      matrix[i][6] = i % 2 === 0;
    }

    // Deterministic data modules from string hash
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= gridSize - 8;
        const inBotLeft = r >= gridSize - 8 && c < 8;
        const inCenterLogo = r >= 8 && r <= 12 && c >= 8 && c <= 12;
        if (inTopLeft || inTopRight || inBotLeft || r === 6 || c === 6 || inCenterLogo) {
          continue;
        }
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        matrix[r][c] = (hash >>> 0) % 10 < 5;
      }
    }

    return matrix;
  }, [value]);

  const gridSize = 21;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      className="bg-white rounded-xl p-2 border border-slate-200"
      aria-label={`QR code for ${value}`}
    >
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={0.92}
              height={0.92}
              rx={0.14}
              fill={fgColor}
            />
          ) : null
        )
      )}
      <rect x={8.4} y={8.4} width={4.2} height={4.2} rx={0.9} fill="#5F259F" />
      <text
        x={10.5}
        y={11.35}
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={2.6}
        fontWeight={800}
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        ₹
      </text>
    </svg>
  );
}
