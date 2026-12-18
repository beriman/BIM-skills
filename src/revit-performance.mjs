const metrics = [
  ['fileBytes', 'maxFileBytes'],
  ['openMs', 'maxOpenMs'],
  ['saveMs', 'maxSaveMs'],
  ['regenerateMs', 'maxRegenerateMs'],
  ['criticalWarnings', 'maxCriticalWarnings'],
];
const count = value => Number.isSafeInteger(value) && value >= 0;
const text = value => typeof value === 'string' && value.trim().length > 0;

/**
 * Compare external measurements from one repeatable benchmark profile.
 * All ceilings are project inputs, not universal RVT-size recommendations.
 */
export function reviewRevitPerformance({ baseline, candidate, limits } = {}) {
  if (!text(baseline?.profileId) || baseline.profileId !== candidate?.profileId) {
    return { status: 'needs_measurements', reason: 'measurement_profiles_differ' };
  }
  if (!metrics.every(([key, limit]) => count(baseline[key]) && count(candidate[key]) && count(limits?.[limit])) ||
      baseline.fileBytes === 0 || candidate.fileBytes === 0 || !count(limits.maxGrowthBytes)) {
    return { status: 'needs_measurements', reason: 'measurements_or_limits_missing' };
  }
  const comparisons = metrics.map(([metric, limit]) => ({
    metric, baseline: baseline[metric], candidate: candidate[metric], limit: limits[limit],
    exceeded: candidate[metric] > limits[limit],
  }));
  const growthBytes = candidate.fileBytes - baseline.fileBytes;
  comparisons.push({ metric: 'growthBytes', baseline: 0, candidate: growthBytes, limit: limits.maxGrowthBytes,
    exceeded: growthBytes > limits.maxGrowthBytes });
  return { status: comparisons.some(row => row.exceeded) ? 'needs_optimization' : 'ready_for_review',
    profileId: baseline.profileId, comparisons };
}
