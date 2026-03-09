export type GridCell = { x: number; y: number; w: number; h: number };

// Generate a simple uniform grid of rectangles (origin at top-left of grid)
export function generateGrid(originX: number, originY: number, cols: number, rows: number, cellW: number, cellH: number, hGap: number = 0, vGap: number = 0): GridCell[] {
  const cells: GridCell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = originX + c * (cellW + hGap);
      const y = originY + r * (cellH + vGap);
      cells.push({ x, y, w: cellW, h: cellH });
    }
  }
  return cells;
}
