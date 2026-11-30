/**
 * Attendance calculation engine
 * Attendance Percentage = (Attended Classes / Total Conducted Classes) * 100
 * Cancelled sessions must not count in denominator.
 * PRESENT and LATE count as attended. EXCUSED counts if policy is enabled.
 */

const calculateAttendanceStats = ({
  totalConducted = 0,
  presentCount = 0,
  lateCount = 0,
  excusedCount = 0,
  absentCount = 0,
  excusedCountsAsAttended = false,
  minThresholdPercentage = 75
}) => {
  const conducted = Number(totalConducted) || 0;
  let attended = (Number(presentCount) || 0) + (Number(lateCount) || 0);

  if (excusedCountsAsAttended) {
    attended += Number(excusedCount) || 0;
  }

  const percentage = conducted > 0 ? Number(((attended / conducted) * 100).toFixed(2)) : 100.0;
  const isDefaulter = conducted > 0 && percentage < minThresholdPercentage;

  // Recovery calculator:
  // How many consecutive future classes (x) must the student attend so that (attended + x) / (conducted + x) >= T / 100?
  // x * (1 - T/100) >= (T/100) * conducted - attended
  // x = ceil(((T/100) * conducted - attended) / (1 - T/100))
  let classesNeededToReachThreshold = 0;
  const targetFraction = minThresholdPercentage / 100;

  if (conducted > 0 && percentage < minThresholdPercentage) {
    if (targetFraction < 1) {
      const required = (targetFraction * conducted - attended) / (1 - targetFraction);
      classesNeededToReachThreshold = Math.max(0, Math.ceil(required));
    } else {
      classesNeededToReachThreshold = Infinity;
    }
  }

  // Margin calculator: how many classes can the student miss while maintaining >= threshold?
  let classesCanAffordToMiss = 0;
  if (conducted > 0 && percentage >= minThresholdPercentage) {
    // attended / (conducted + y) >= targetFraction
    // attended >= targetFraction * conducted + targetFraction * y
    // y <= (attended - targetFraction * conducted) / targetFraction
    const buffer = (attended - targetFraction * conducted) / targetFraction;
    classesCanAffordToMiss = Math.max(0, Math.floor(buffer));
  }

  return {
    totalConducted: conducted,
    attended,
    presentCount: Number(presentCount) || 0,
    lateCount: Number(lateCount) || 0,
    excusedCount: Number(excusedCount) || 0,
    absentCount: Number(absentCount) || 0,
    percentage,
    minThresholdPercentage,
    isDefaulter,
    classesNeededToReachThreshold,
    classesCanAffordToMiss
  };
};

module.exports = {
  calculateAttendanceStats
};
