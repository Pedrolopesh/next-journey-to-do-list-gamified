// Normalizes vulnerability findings from several sources and removes duplicates.

/** Packages and versions installed according to a pnpm lockfile (v9 format). */
export function packagesFromLockfile(text) {
  const start = text.indexOf('\npackages:\n');
  if (start === -1) return [];
  const end = text.indexOf('\nsnapshots:\n', start);
  const section = text.slice(start, end === -1 ? undefined : end);
  const seen = new Set();
  for (const match of section.matchAll(/^ {2}'?((?:@[^/\s']+\/)?[^@\s']+)@([^\s':(]+)[^\n]*:$/gm)) {
    // Git, tarball, file and alias specs are not registry versions: OSV cannot answer for them
    if (/^\d+\.\d+\.\d+/.test(match[2])) seen.add(`${match[1]}@${match[2]}`);
  }
  return [...seen].map((entry) => {
    const at = entry.lastIndexOf('@');
    return { name: entry.slice(0, at), version: entry.slice(at + 1) };
  });
}

/** `pnpm audit --json` (npm audit v1 shape). */
export function findingsFromAudit(report) {
  // An error object or an unknown shape is not "no findings": fail so the scan reports the source as unchecked
  if (
    !report ||
    report.error ||
    typeof report.advisories !== 'object' ||
    report.advisories === null
  ) {
    throw new Error('pnpm audit did not return a report');
  }
  return Object.values(report.advisories).map((advisory) => ({
    source: 'pnpm-audit',
    package: advisory.module_name,
    ids: [advisory.github_advisory_id, ...(advisory.cves ?? [])].filter(Boolean),
    severity: advisory.severity,
    summary: advisory.title,
  }));
}

/** Result of the OSV batch query, in the same order as `packages`. */
export function findingsFromOsv(packages, results) {
  return results.flatMap((result, index) =>
    (result.vulns ?? []).map((vuln) => ({
      source: 'osv',
      package: packages[index].name,
      version: packages[index].version,
      ids: [vuln.id, ...(vuln.aliases ?? [])],
      severity: vuln.database_specific?.severity?.toLowerCase() ?? 'unknown',
      summary: vuln.summary ?? '',
    })),
  );
}

/** Open alerts from the GitHub Dependabot API. */
export function findingsFromDependabot(alerts) {
  return alerts
    .filter((alert) => alert.state === 'open')
    .map((alert) => ({
      source: 'dependabot',
      package: alert.dependency.package.name,
      ids: [alert.security_advisory.ghsa_id, alert.security_advisory.cve_id].filter(Boolean),
      severity: alert.security_advisory.severity,
      summary: alert.security_advisory.summary,
    }));
}

/** Open alerts from the GitHub code scanning (CodeQL) API. */
export function findingsFromCodeScanning(alerts) {
  if (!Array.isArray(alerts)) throw new Error('code scanning alerts were not returned as a list');
  return alerts
    .filter((alert) => alert.state === 'open')
    .map((alert) => ({
      source: 'code-scanning',
      package: `${alert.most_recent_instance?.location?.path ?? 'code'}`,
      ids: [`${alert.tool?.name ?? 'scanner'}:${alert.rule?.id ?? alert.number}`],
      severity: alert.rule?.security_severity_level ?? alert.rule?.severity ?? 'unknown',
      summary: alert.rule?.description ?? '',
    }));
}

const rank = { critical: 4, high: 3, moderate: 2, low: 1, unknown: 0 };
const normalizeSeverity = (value) => (value === 'medium' ? 'moderate' : (value ?? 'unknown'));

/** One entry per package and advisory, even when sources use different identifiers (GHSA, CVE). */
export function dedupeFindings(findings) {
  const groups = [];
  for (const finding of findings) {
    const group = groups.find(
      (existing) =>
        existing.package === finding.package && existing.ids.some((id) => finding.ids.includes(id)),
    );
    if (!group) {
      groups.push({
        ...finding,
        severity: normalizeSeverity(finding.severity),
        ids: [...new Set(finding.ids)],
        sources: [finding.source],
      });
      continue;
    }
    group.ids = [...new Set([...group.ids, ...finding.ids])];
    group.sources = [...new Set([...group.sources, finding.source])];
    const severity = normalizeSeverity(finding.severity);
    if ((rank[severity] ?? 0) > (rank[group.severity] ?? 0)) group.severity = severity;
    group.summary ||= finding.summary;
  }
  return groups
    .map(({ source: _source, ...group }) => group)
    .sort((a, b) => (rank[b.severity] ?? 0) - (rank[a.severity] ?? 0));
}
