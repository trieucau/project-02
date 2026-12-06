import { Cpu, Database, Gauge, HardDrive, Layers } from 'lucide-react';
import { DATASET_SCALES } from '../constants/question';
import type { EngineTelemetry } from '../types/question';
import { formatNumber } from '../utils/format';

interface PerformanceHudProps {
  datasetSize: number;
  telemetry: EngineTelemetry;
  isBuilding: boolean;
  buildProgress: number;
  isQuerying: boolean;
  onChangeScale: (size: number) => void;
}

const SCALE_LABELS: Record<number, string> = {
  1_000: '1K',
  100_000: '100K',
  1_000_000: '1M',
  10_000_000: '10M',
};

export function PerformanceHud({
  datasetSize,
  telemetry,
  isBuilding,
  buildProgress,
  isQuerying,
  onChangeScale,
}: PerformanceHudProps) {
  return (
    <section
      className="telemetry-hud"
      aria-label="Thông số hiệu năng hệ thống"
    >
      <div className="telemetry-metrics">
        <div className="metric-pill">
          <Database size={15} className="metric-icon" aria-hidden="true" />
          <span className="metric-label">Tổng kho:</span>
          <strong className="metric-value">
            {formatNumber(telemetry.totalRecords)}
          </strong>
        </div>

        <div className="metric-pill">
          <Layers size={15} className="metric-icon" aria-hidden="true" />
          <span className="metric-label">Khớp bộ lọc:</span>
          <strong className="metric-value">
            {formatNumber(telemetry.matchedRecords)}
          </strong>
        </div>

        <div className="metric-pill metric-pill--speed">
          <Gauge size={15} className="metric-icon" aria-hidden="true" />
          <span className="metric-label">Truy vấn Worker:</span>
          <strong className="metric-value">
            {isQuerying ? '...' : `${telemetry.lastQueryTimeMs} ms`}
          </strong>
        </div>

        <div className="metric-pill">
          <Cpu size={15} className="metric-icon" aria-hidden="true" />
          <span className="metric-label">Dựng Bitset:</span>
          <strong className="metric-value">
            {telemetry.indexBuildTimeMs} ms
          </strong>
        </div>

        <div className="metric-pill">
          <HardDrive size={15} className="metric-icon" aria-hidden="true" />
          <span className="metric-label">RAM Engine:</span>
          <strong className="metric-value">
            ~{telemetry.estimatedMemoryMb} MB
          </strong>
        </div>
      </div>

      <div className="scale-switcher" role="group" aria-label="Quy mô dữ liệu test">
        <span className="scale-label">Quy mô:</span>
        {DATASET_SCALES.map((scale) => (
          <button
            key={scale}
            type="button"
            className={`scale-btn${datasetSize === scale ? ' scale-btn--active' : ''}`}
            disabled={isBuilding}
            onClick={() => onChangeScale(scale)}
          >
            {SCALE_LABELS[scale] ?? formatNumber(scale)}
          </button>
        ))}
      </div>

      {isBuilding && (
        <div className="build-progress-wrap" role="status" aria-live="polite">
          <div className="build-progress-text">
            Đang khởi tạo & lập chỉ mục Bitset cho{' '}
            {formatNumber(datasetSize)} câu hỏi... ({buildProgress}%)
          </div>
          <div className="build-progress-track">
            <div
              className="build-progress-bar"
              style={{ width: `${buildProgress}%` }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
