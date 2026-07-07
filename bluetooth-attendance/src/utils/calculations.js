// Analytics calculation helper functions

export const calculateAttendanceStats = (records) => {
  if (!records || records.length === 0) {
    return { total: 0, present: 0, absent: 0, percentage: 0 };
  }

  const total = records.length;
  const present = records.filter(r => r.status === 'Present').length;
  const absent = total - present;
  const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

  return { total, present, absent, percentage };
};

export const calculateSubjectWiseAttendance = (records) => {
  const subjectMap = {};

  records.forEach(record => {
    if (!subjectMap[record.subject]) {
      subjectMap[record.subject] = { total: 0, present: 0 };
    }
    subjectMap[record.subject].total += 1;
    if (record.status === 'Present') {
      subjectMap[record.subject].present += 1;
    }
  });

  return Object.entries(subjectMap).map(([subject, data]) => ({
    subject,
    total: data.total,
    present: data.present,
    absent: data.total - data.present,
    percentage: Math.round((data.present / data.total) * 100),
  }));
};

export const calculateDateWiseTrend = (records, days = 7) => {
  const trend = {};
  const today = new Date();

  // Initialize last 7 days
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    trend[dateStr] = { total: 0, present: 0 };
  }

  // Fill with actual data
  records.forEach(record => {
    if (trend[record.date]) {
      trend[record.date].total += 1;
      if (record.status === 'Present') {
        trend[record.date].present += 1;
      }
    }
  });

  return Object.entries(trend).map(([date, data]) => ({
    date,
    attendance: data.total > 0 ? Math.round((data.present / data.total) * 100) : 0,
    present: data.present,
    total: data.total,
  }));
};

export const generateDummyAttendanceData = () => {
  const subjects = ['Math', 'Physics', 'Chemistry', 'Biology', 'English', 'History'];
  const records = [];
  const today = new Date();

  // Generate 60 records over last 60 days
  for (let i = 0; i < 60; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // 2-3 classes per day
    const classCount = Math.random() > 0.5 ? 2 : 3;
    for (let j = 0; j < classCount; j++) {
      const subject = subjects[Math.floor(Math.random() * subjects.length)];
      records.push({
        id: `${dateStr}-${j}`,
        date: dateStr,
        subject,
        status: Math.random() > 0.15 ? 'Present' : 'Absent', // 85% present rate
        timestamp: new Date(date).toString(),
      });
    }
  }

  return records;
};

export const calculateClassPerformance = (records) => {
  const classMap = {};

  records.forEach(record => {
    if (!classMap[record.className]) {
      classMap[record.className] = { total: 0, present: 0 };
    }
    classMap[record.className].total += 1;
    if (record.status === 'Present') {
      classMap[record.className].present += 1;
    }
  });

  return Object.entries(classMap)
    .map(([className, data]) => ({
      name: className,
      attendance: data.total > 0 ? Math.round((data.present / data.total) * 100) : 0,
      students: 0,
    }))
    .sort((a, b) => b.attendance - a.attendance);
};

export const identifyAtRiskStudents = (students, attendanceRecords) => {
  return students
    .map(student => {
      const studentRecords = attendanceRecords.filter(r => r.studentId === student.id);
      const stats = calculateAttendanceStats(studentRecords);
      return {
        ...student,
        attendance: stats.percentage,
        status: stats.percentage >= 75 ? 'Good' : stats.percentage >= 60 ? 'Warning' : 'Critical',
      };
    })
    .filter(s => s.attendance < 75)
    .sort((a, b) => a.attendance - b.attendance);
};
