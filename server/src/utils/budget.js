function computeBudgetStatus(spent, limitAmount) {
  const safeSpent = Number(spent) || 0;
  const safeLimit = Number(limitAmount) || 0;
  const percentage = safeLimit > 0 ? Math.round((safeSpent / safeLimit) * 1000) / 10 : 0;
  const remaining = Math.round((safeLimit - safeSpent) * 100) / 100;

  let status = 'on_track';
  if (percentage >= 100) {
    status = 'exceeded';
  } else if (percentage >= 80) {
    status = 'warning';
  }

  return {
    spent: Math.round(safeSpent * 100) / 100,
    limitAmount: safeLimit,
    remaining,
    percentage,
    status,
  };
}

module.exports = { computeBudgetStatus };
