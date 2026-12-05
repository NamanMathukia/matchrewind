"use client";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Info } from "lucide-react";
import type { MomentumPoint, Perspective, TurningPoint } from "@/lib/analytics";

export function MomentumChart({
  points,
  markers,
  start,
  end,
  perspective,
}: {
  points: MomentumPoint[];
  markers: TurningPoint[];
  start: number;
  end: number;
  perspective: Perspective;
}) {
  const current = points.at(-1)?.index ?? 0;
  return (
    <section className="panel dashboard-panel momentum">
      <div className="panel-heading">
        <div className="heading-icon teal">
          <Activity size={18} />
        </div>
        <div>
          <h2>Chase momentum</h2>
          <p>
            {perspective === "bowling"
              ? "Higher puts the bowling side in control"
              : "Higher means more pressure on the chase"}
          </p>
        </div>
      </div>
      <details className="chart-info">
        <summary>
          <Info size={14} /> About the pressure index
        </summary>
        <p>
          A 0–100 heuristic based on required run rate, wickets lost and balls
          used. Terminal values indicate a successful chase (0), tie (50), or
          successful defence (100). This index has no win probability
          calibration.
        </p>
      </details>
      {current === 0 ? (
        <div className="empty-chart">
          Play a delivery to see chase pressure change.
        </div>
      ) : (
        <div
          className="chart"
          aria-label="Line chart of chase pressure by over"
        >
          <ResponsiveContainer
            width="100%"
            height={205}
            initialDimension={{ width: 360, height: 205 }}
          >
            <ComposedChart
              data={points}
              margin={{ top: 9, right: 13, bottom: 10, left: 0 }}
            >
              <defs>
                <linearGradient id="pressure-fill" x2="0" y2="1">
                  <stop offset="0%" stopColor="#48d6ba" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#48d6ba" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#292e3d" vertical={false} />
              <XAxis
                type="number"
                dataKey="index"
                domain={[0, current]}
                tickFormatter={(index) =>
                  points[index]?.over.split(" ")[0] ?? ""
                }
                tickCount={5}
                tick={{ fill: "#a9afbf", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                label={{
                  value: "Over",
                  position: "insideBottom",
                  offset: -8,
                  fill: "#a9afbf",
                  fontSize: 11,
                }}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                width={53}
                label={{
                  value: "Pressure",
                  angle: -90,
                  position: "insideLeft",
                  fill: "#a9afbf",
                  fontSize: 11,
                }}
                tick={{ fill: "#a9afbf", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                labelFormatter={(index) =>
                  "Over " + (points[Number(index)]?.over ?? "")
                }
                formatter={(value) => [value, "Pressure / 100"]}
                contentStyle={{
                  background: "#181d29",
                  border: "1px solid #353d50",
                  borderRadius: 8,
                  color: "#f0f2f7",
                }}
              />
              {start < end && (
                <ReferenceArea
                  x1={start}
                  x2={end}
                  fill="#ff6b62"
                  fillOpacity={0.12}
                />
              )}
              <Area
                type="monotone"
                dataKey="pressure"
                stroke="#48d6ba"
                strokeWidth={2}
                fill="url(#pressure-fill)"
                isAnimationActive={false}
              />
              <ReferenceLine
                x={current}
                stroke="#a6aebd"
                strokeDasharray="4 4"
              />
              {markers
                .filter((marker) => marker.index <= current)
                .map((marker) => (
                  <ReferenceDot
                    key={marker.id}
                    x={marker.index}
                    y={marker.pressureAfter}
                    r={4}
                    fill="#ff746d"
                    stroke="#141824"
                    strokeWidth={1.5}
                  />
                ))}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="chart-legend">
        <span>
          <i /> Chase pressure
        </span>
        <span>
          <i /> Missed interval
        </span>
        <span>
          <i /> Turning point
        </span>
      </div>
    </section>
  );
}
