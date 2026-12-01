const { query } = require('../config/db');
const { calculateAttendanceStats } = require('../utils/attendanceCalculator');

const getDayName = (date = new Date()) => {
  const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  return days[date.getDay()];
};

const getAdminDashboard = async (req, res, next) => {
  try {
    // 1. Settings
    const [minSetting] = await query(
      'SELECT setting_value FROM attendance_settings WHERE setting_key = "minimum_attendance_percentage"'
    );
    const minThreshold = parseFloat(minSetting?.setting_value || '75');

    // 2. High-level metric counts
    const [counts] = await query(`
      SELECT 
        (SELECT COUNT(*) FROM students s JOIN users u ON s.user_id = u.id WHERE u.is_active = 1) as total_students,
        (SELECT COUNT(*) FROM faculty f JOIN users u ON f.user_id = u.id WHERE u.is_active = 1) as total_faculty,
        (SELECT COUNT(*) FROM departments) as total_departments,
        (SELECT COUNT(*) FROM class_sessions WHERE session_date = CURDATE() AND status = 'COMPLETED') as classes_today
    `);

    // 3. Institution-wide Average Attendance
    const [overallAtt] = await query(`
      SELECT 
        COUNT(ar.id) as total_marks,
        SUM(CASE WHEN ar.status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) as attended_marks
      FROM attendance_records ar
      JOIN class_sessions cs ON ar.session_id = cs.id
      WHERE cs.status = 'COMPLETED'
    `);

    const averageAttendance = overallAtt?.total_marks > 0
      ? Number(((overallAtt.attended_marks / overallAtt.total_marks) * 100).toFixed(1))
      : 0;

    // 4. Daily attendance trend (last 10 session dates)
    const dailyTrend = await query(`
      SELECT 
        cs.session_date,
        COUNT(ar.id) as total_marked,
        SUM(CASE WHEN ar.status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) as attended,
        ROUND((SUM(CASE WHEN ar.status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) / COUNT(ar.id)) * 100, 1) as percentage
      FROM class_sessions cs
      JOIN attendance_records ar ON ar.session_id = cs.id
      WHERE cs.status = 'COMPLETED'
      GROUP BY cs.session_date
      ORDER BY cs.session_date ASC
      LIMIT 10
    `);

    // 5. Department-wise attendance
    const departmentStats = await query(`
      SELECT 
        d.id, d.code, d.name,
        COUNT(ar.id) as total_marked,
        SUM(CASE WHEN ar.status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) as attended,
        COALESCE(ROUND((SUM(CASE WHEN ar.status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) / COUNT(ar.id)) * 100, 1), 0) as percentage
      FROM departments d
      JOIN subjects sub ON sub.department_id = d.id
      JOIN class_sessions cs ON cs.subject_id = sub.id
      JOIN attendance_records ar ON ar.session_id = cs.id
      WHERE cs.status = 'COMPLETED'
      GROUP BY d.id, d.code, d.name
      ORDER BY d.code ASC
    `);

    // 6. Student attendance rollup (identifying students below 75%)
    const studentAggregates = await query(`
      SELECT 
        s.id, s.roll_number, s.first_name, s.last_name,
        d.code as department_code,
        COUNT(ar.id) as total_conducted,
        SUM(CASE WHEN ar.status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) as attended,
        COALESCE(ROUND((SUM(CASE WHEN ar.status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) / COUNT(ar.id)) * 100, 1), 100.0) as percentage
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN departments d ON s.department_id = d.id
      LEFT JOIN attendance_records ar ON ar.student_id = s.id
      LEFT JOIN class_sessions cs ON ar.session_id = cs.id AND cs.status = 'COMPLETED'
      WHERE u.is_active = 1
      GROUP BY s.id, s.roll_number, s.first_name, s.last_name, d.code
      ORDER BY percentage ASC
    `);

    const studentsBelowThreshold = studentAggregates.filter(
      (s) => s.total_conducted > 0 && s.percentage < minThreshold
    );

    const lowestAttendanceStudents = studentAggregates
      .filter((s) => s.total_conducted > 0)
      .slice(0, 5)
      .map((st) => {
        const stats = calculateAttendanceStats({
          totalConducted: st.total_conducted,
          presentCount: st.attended,
          minThresholdPercentage: minThreshold
        });
        return {
          ...st,
          classesNeededToRecover: stats.classesNeededToReachThreshold
        };
      });

    // 7. Recent attendance modifications from audit_logs
    const recentModifications = await query(`
      SELECT al.*, u.email as changed_by_email
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE al.action = 'EDIT_ATTENDANCE'
      ORDER BY al.created_at DESC
      LIMIT 6
    `);

    res.json({
      success: true,
      data: {
        metrics: {
          totalStudents: counts.total_students,
          totalFaculty: counts.total_faculty,
          totalDepartments: counts.total_departments,
          classesConductedToday: counts.classes_today,
          averageAttendance,
          studentsBelowThresholdCount: studentsBelowThreshold.length,
          minThresholdPercentage: minThreshold
        },
        dailyTrend,
        departmentStats,
        lowestAttendanceStudents,
        recentModifications
      }
    });
  } catch (err) {
    next(err);
  }
};

const getFacultyDashboard = async (req, res, next) => {
  try {
    const facultyId = req.user.facultyId;
    const todayDay = getDayName();

    if (!facultyId) {
      return res.status(403).json({ success: false, message: 'Faculty profile not found' });
    }

    // 1. Today's classes from timetable
    const todayClasses = await query(`
      SELECT t.*,
             sub.name as subject_name, sub.code as subject_code,
             sec.name as section_name,
             c.room_number, c.building,
             (SELECT cs.id FROM class_sessions cs 
              WHERE cs.timetable_id = t.id AND cs.session_date = CURDATE() LIMIT 1) as session_id,
             (SELECT cs.status FROM class_sessions cs 
              WHERE cs.timetable_id = t.id AND cs.session_date = CURDATE() LIMIT 1) as session_status
      FROM timetable t
      JOIN subjects sub ON t.subject_id = sub.id
      JOIN sections sec ON t.section_id = sec.id
      LEFT JOIN classrooms c ON t.classroom_id = c.id
      WHERE t.faculty_id = ? AND t.day_of_week = ?
      ORDER BY t.start_time ASC
    `, [facultyId, todayDay]);

    // 2. Pending attendance sessions (in progress or created today without completion)
    const pendingSessions = await query(`
      SELECT cs.*,
             sub.name as subject_name, sub.code as subject_code,
             sec.name as section_name,
             (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = cs.id AND ar.status != 'UNMARKED') as recorded_count,
             (SELECT COUNT(*) FROM enrollments e WHERE e.subject_id = cs.subject_id AND e.section_id = cs.section_id AND e.status = 'ACTIVE') as total_enrolled
      FROM class_sessions cs
      JOIN subjects sub ON cs.subject_id = sub.id
      JOIN sections sec ON cs.section_id = sec.id
      WHERE cs.faculty_id = ? AND cs.status = 'IN_PROGRESS'
      ORDER BY cs.session_date DESC, cs.start_time DESC
    `, [facultyId]);

    // 3. Recently finalized attendance
    const recentFinalized = await query(`
      SELECT cs.*,
             sub.name as subject_name, sub.code as subject_code,
             sec.name as section_name,
             (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = cs.id AND ar.status IN ('PRESENT', 'LATE')) as attended_count,
             (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = cs.id) as total_marked
      FROM class_sessions cs
      JOIN subjects sub ON cs.subject_id = sub.id
      JOIN sections sec ON cs.section_id = sec.id
      WHERE cs.faculty_id = ? AND cs.status = 'COMPLETED'
      ORDER BY cs.finalized_at DESC
      LIMIT 5
    `, [facultyId]);

    // 4. Subject-wise statistics for this faculty
    const subjectStats = await query(`
      SELECT 
        sub.id as subject_id, sub.code as subject_code, sub.name as subject_name,
        sec.name as section_name,
        COUNT(DISTINCT cs.id) as total_conducted,
        (SELECT COUNT(*) FROM enrollments e WHERE e.subject_id = sub.id AND e.section_id = sec.id AND e.status = 'ACTIVE') as total_students,
        ROUND(COALESCE(
          (SUM(CASE WHEN ar.status IN ('PRESENT', 'LATE') THEN 1 ELSE 0 END) / NULLIF(COUNT(ar.id), 0)) * 100, 
          0
        ), 1) as avg_attendance_percentage
      FROM faculty_assignments fa
      JOIN subjects sub ON fa.subject_id = sub.id
      JOIN sections sec ON fa.section_id = sec.id
      LEFT JOIN class_sessions cs ON cs.subject_id = sub.id AND cs.section_id = sec.id AND cs.status = 'COMPLETED'
      LEFT JOIN attendance_records ar ON ar.session_id = cs.id
      WHERE fa.faculty_id = ?
      GROUP BY sub.id, sub.code, sub.name, sec.id, sec.name
      ORDER BY sub.code ASC
    `, [facultyId]);

    res.json({
      success: true,
      data: {
        todayClasses,
        pendingSessions,
        recentFinalized,
        subjectStats
      }
    });
  } catch (err) {
    next(err);
  }
};

const getStudentDashboard = async (req, res, next) => {
  try {
    const student = req.user.student;
    if (!student || !req.user.studentId) {
      return res.status(403).json({ success: false, message: 'Student profile not found' });
    }

    const studentId = req.user.studentId;
    const todayDay = getDayName();

    // 1. Minimum attendance threshold setting
    const [setting] = await query(
      'SELECT setting_value FROM attendance_settings WHERE setting_key = "minimum_attendance_percentage"'
    );
    const minThreshold = parseFloat(setting?.setting_value || '75');

    // 2. Subject-wise attendance calculation
    const subjectBreakdown = await query(`
      SELECT 
        sub.id as subject_id, sub.code as subject_code, sub.name as subject_name, sub.credits,
        COUNT(DISTINCT cs.id) as total_conducted,
        SUM(CASE WHEN ar.status = 'PRESENT' THEN 1 ELSE 0 END) as present_count,
        SUM(CASE WHEN ar.status = 'LATE' THEN 1 ELSE 0 END) as late_count,
        SUM(CASE WHEN ar.status = 'EXCUSED' THEN 1 ELSE 0 END) as excused_count,
        SUM(CASE WHEN ar.status = 'ABSENT' THEN 1 ELSE 0 END) as absent_count
      FROM enrollments e
      JOIN subjects sub ON e.subject_id = sub.id
      LEFT JOIN class_sessions cs ON cs.subject_id = sub.id AND cs.section_id = e.section_id AND cs.status = 'COMPLETED'
      LEFT JOIN attendance_records ar ON ar.session_id = cs.id AND ar.student_id = e.student_id
      WHERE e.student_id = ? AND e.status = 'ACTIVE'
      GROUP BY sub.id, sub.code, sub.name, sub.credits
      ORDER BY sub.code ASC
    `, [studentId]);

    let totalInstitutionConducted = 0;
    let totalInstitutionPresent = 0;
    let totalInstitutionLate = 0;
    let totalInstitutionExcused = 0;
    let totalInstitutionAbsent = 0;

    const subjectsWithStats = subjectBreakdown.map((sub) => {
      totalInstitutionConducted += Number(sub.total_conducted);
      totalInstitutionPresent += Number(sub.present_count);
      totalInstitutionLate += Number(sub.late_count);
      totalInstitutionExcused += Number(sub.excused_count);
      totalInstitutionAbsent += Number(sub.absent_count);

      const stats = calculateAttendanceStats({
        totalConducted: sub.total_conducted,
        presentCount: sub.present_count,
        lateCount: sub.late_count,
        excusedCount: sub.excused_count,
        absentCount: sub.absent_count,
        minThresholdPercentage: minThreshold
      });

      return {
        subjectId: sub.subject_id,
        code: sub.subject_code,
        name: sub.subject_name,
        credits: sub.credits,
        ...stats
      };
    });

    // Overall aggregate across all subjects
    const overallStats = calculateAttendanceStats({
      totalConducted: totalInstitutionConducted,
      presentCount: totalInstitutionPresent,
      lateCount: totalInstitutionLate,
      excusedCount: totalInstitutionExcused,
      absentCount: totalInstitutionAbsent,
      minThresholdPercentage: minThreshold
    });

    // 3. Today's timetable
    const todayTimetable = await query(`
      SELECT t.*,
             sub.name as subject_name, sub.code as subject_code,
             f.first_name as faculty_first_name, f.last_name as faculty_last_name,
             c.room_number, c.building,
             (SELECT cs.status FROM class_sessions cs 
              WHERE cs.timetable_id = t.id AND cs.session_date = CURDATE() LIMIT 1) as session_status
      FROM timetable t
      JOIN subjects sub ON t.subject_id = sub.id
      JOIN faculty f ON t.faculty_id = f.id
      LEFT JOIN classrooms c ON t.classroom_id = c.id
      WHERE t.section_id = ? AND t.day_of_week = ?
      ORDER BY t.start_time ASC
    `, [student.current_section_id, todayDay]);

    // 4. Recent attendance activity / calendar entries
    const recentActivity = await query(`
      SELECT cs.session_date, cs.start_time, cs.topic, cs.attendance_mode,
             sub.name as subject_name, sub.code as subject_code,
             COALESCE(ar.status, 'UNMARKED') as status,
             ar.marked_at, ar.remarks
      FROM class_sessions cs
      JOIN subjects sub ON cs.subject_id = sub.id
      JOIN enrollments e ON e.subject_id = cs.subject_id AND e.student_id = ?
      LEFT JOIN attendance_records ar ON ar.session_id = cs.id AND ar.student_id = ?
      WHERE cs.status = 'COMPLETED'
      ORDER BY cs.session_date DESC, cs.start_time DESC
      LIMIT 15
    `, [studentId, studentId]);

    // 5. Active low-attendance alerts
    const lowAttendanceAlerts = subjectsWithStats.filter(
      (sub) => sub.totalConducted > 0 && sub.isDefaulter
    );

    res.json({
      success: true,
      data: {
        student: {
          id: student.student_id,
          rollNumber: student.roll_number,
          admissionNumber: student.admission_number,
          firstName: student.first_name,
          lastName: student.last_name,
          departmentName: student.department_name,
          sectionName: student.section_name
        },
        overall: overallStats,
        subjects: subjectsWithStats,
        todayTimetable,
        recentActivity,
        lowAttendanceAlerts
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminDashboard,
  getFacultyDashboard,
  getStudentDashboard
};
