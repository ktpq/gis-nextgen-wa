import { WaterReport } from '../../types/water-report';

export function hasValidReportLocation(report: WaterReport): boolean {
  return (
    Number.isFinite(report.latitude) &&
    Number.isFinite(report.longitude) &&
    Math.abs(report.latitude) <= 90 &&
    Math.abs(report.longitude) <= 180
  );
}
