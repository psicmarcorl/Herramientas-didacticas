import React from "react";

export default function PixelSprite({ rows, colors, className = "" }) {
  const w = rows[0].length;
  const h = rows.length;
  const rects = [];
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== ".") rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={colors[c] || "#000000"} />);
    })
  );
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`w-full h-auto ${className}`} shapeRendering="crispEdges" style={{ imageRendering: "pixelated" }}>
      {rects}
    </svg>
  );
}
