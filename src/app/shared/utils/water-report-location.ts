import { MapLocation } from '../../types/map-location';

export function hasValidReportLocation(report: MapLocation): boolean {
  return (
    Number.isFinite(report.latitude) &&
    Number.isFinite(report.longitude) &&
    Math.abs(report.latitude) <= 90 &&
    Math.abs(report.longitude) <= 180
  );
}
