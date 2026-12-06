import { AlertTriangle, Cpu, Database, Gauge, HardDrive, Layers } from 'lucide-react';
import { useState } from 'react';
import { DATASET_SCALES } from '../constants/question';
import type { EngineTelemetry } from '../types/question';
import { formatNumber } from '../utils/format';

interface PerformanceHudProps {
  datasetSize: number;
  telemetry: EngineTelemetry;
  isBuilding: boolean;
  buildProgress: number;
  isQuerying: boolean;
  hasCustomMutations: boolean;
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
  hasCustomMutations,
  onChangeScale,
}: PerformanceHudProps) {
  const [pendingScale, setPendingScale] = useState<number | null>(null);

  const handleScaleClick = (scale: number) => {
    if (scale === datasetSize) {
      return;
    }
    if (hasCustomMutations) {
      setPendingScale(scale);
      return;
    }
    setPendingScale(null);
    onChangeScale(scale);
  };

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
            onClick={() => handleScaleClick(scale)}
          >
            {SCALE_LABELS[scale] ?? formatNumber(scale)}
          </button>
        ))}
      </div>

      {pendingScale !== null && (
        <div className="hud-inline-warning" role="alert">
          <div className="hud-warning-text">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>
              Bạn đang có thay đổi trong phiên hiện tại. Chuyển sang quy mô{' '}
              <strong>{SCALE_LABELS[pendingScale]}</strong> sẽ nạp lại dữ liệu
              mẫu mới.
            </span>
          </div>
          <div className="hud-warning-actions">
            <button
              type="button"
              className="btn-hud-confirm"
              onClick={() => {
                const target = pendingScale;
                setPendingScale(null);
                onChangeScale(target);
              }}
            >
              Xác nhận chuyển
            </button>
            <button
              type="button"
              className="btn-hud-cancel"
              onClick={() => setPendingScale(null)}
            >
              Giữ lại
            </button>
          </div>
        </div>
      )}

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
