export function evaluateReleaseGate(statusDocument) {
  const errors = []
  if (statusDocument?.product !== 'GREENHAVEN') errors.push('release status product must be GREENHAVEN')
  if (statusDocument?.releaseTrain !== 'RUN700') errors.push('release train must be RUN700')
  if (!/^0\.338\.\d+$/.test(statusDocument?.packageVersion ?? '')) errors.push('release package version must be a valid 0.338 patch version')
  const required = statusDocument?.releasePolicy?.requiredClosedPlans
  if (!Array.isArray(required) || required.length !== 5 || required.some((n, i) => n !== i + 1)) {
    errors.push('release policy must require Plans 1–5 in order')
  }
  const planRows = Array.isArray(statusDocument?.plans) ? statusDocument.plans : []
  const planNumbers = planRows.map((plan) => plan?.number)
  if (new Set(planNumbers).size !== planNumbers.length) errors.push('duplicate plan status records are not allowed')
  const plans = new Map(planRows.map((plan) => [plan.number, plan]))
  for (const number of [1, 2, 3, 4, 5]) {
    const plan = plans.get(number)
    if (!plan) { errors.push(`Plan ${number} status record is missing`); continue }
    if (plan.status !== 'CLOSED') errors.push(`Plan ${number} is ${plan.status}; CLOSED is required`)
    if (!Array.isArray(plan.closureEvidence) || plan.closureEvidence.length === 0 || plan.closureEvidence.some((item) => typeof item !== 'string' || !item.trim())) errors.push(`Plan ${number} has no valid closure evidence`)
    if (Array.isArray(plan.blockers) && plan.blockers.some((item) => typeof item === 'string' && item.trim())) errors.push(`Plan ${number} still has open blockers`)
  }
  if (statusDocument?.releasePolicy?.mainnetApproval !== 'NOT_APPROVED') errors.push('Mainnet approval must remain NOT_APPROVED for this Testnet handoff')
  if (statusDocument?.releasePolicy?.databaseMigrationsApplied !== false) errors.push('release packaging must not apply database migrations')
  if (statusDocument?.releasePolicy?.deploymentPerformed !== false) errors.push('release packaging must not deploy')
  if (statusDocument?.releasePolicy?.githubPushOrMergePerformed !== false) errors.push('release packaging must not push or merge')
  const prerequisitesClosed = [1, 2, 3, 4, 5].every((number) => {
    const plan = plans.get(number)
    return plan?.status === 'CLOSED' && Array.isArray(plan.closureEvidence) && plan.closureEvidence.length > 0 && plan.closureEvidence.every((item) => typeof item === 'string' && item.trim()) && (!Array.isArray(plan.blockers) || !plan.blockers.some((item) => typeof item === 'string' && item.trim()))
  })
  const plan6 = plans.get(6)
  if (!plan6) errors.push('Plan 6 status record is missing')
  if (prerequisitesClosed && plan6?.status !== 'READY_TO_PACKAGE') errors.push('Plan 6 must be READY_TO_PACKAGE after Plans 1–5 close')
  if (prerequisitesClosed && statusDocument?.status !== 'RELEASE_READY') errors.push('all closed prerequisites require top-level status RELEASE_READY')
  if (!prerequisitesClosed && statusDocument?.status !== 'RELEASE_BLOCKED') errors.push('open prerequisites require top-level status RELEASE_BLOCKED')
  return { allowed: errors.length === 0 && prerequisitesClosed, errors }
}
