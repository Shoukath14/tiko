import type { HeatmapCell } from '../../core/calc/charts';

interface HeatmapProps {
  cells: HeatmapCell[];
  selectedDate?: string | null;
  onSelectDate?: (date: string) => void;
}

export function Heatmap({ cells, selectedDate, onSelectDate }: HeatmapProps) {
  const weeks: HeatmapCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  const size = 12;
  const gap = 3;
  const width = weeks.length * (size + gap);
  const height = 7 * (size + gap);

  return (
    <div className="overflow-x-auto pb-1">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Activity heatmap"
      >
        {weeks.map((week, wi) =>
          week.map((cell, di) => {
            const x = wi * (size + gap);
            const y = di * (size + gap);
            const isSelected = selectedDate === cell.date;
            const opacity =
              cell.count === 0 ? 1 : cell.count === 1 ? 0.5 : cell.count === 2 ? 0.75 : 1;
            const fill = cell.count === 0 ? 'var(--raised)' : 'var(--accent)';

            return (
              <rect
                key={cell.date}
                x={x}
                y={y}
                width={size}
                height={size}
                rx={3}
                fill={fill}
                fillOpacity={opacity}
                stroke={isSelected ? 'var(--text)' : 'var(--border)'}
                strokeWidth={isSelected ? 1.5 : 0.5}
                className="cursor-pointer"
                onClick={() => onSelectDate?.(cell.date)}
              >
                <title>
                  {cell.date}: {cell.count}
                </title>
              </rect>
            );
          }),
        )}
      </svg>
    </div>
  );
}
