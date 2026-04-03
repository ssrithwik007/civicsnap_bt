const Complaint = require('../models/Complaint');
const Department = require('../models/Department');
const User = require('../models/User');
const { handleControllerError } = require('../utils/httpErrors');

function buildRecentMonths(monthCount = 6) {
  const months = [];
  const today = new Date();

  for (let index = monthCount - 1; index >= 0; index -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth() - index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    months.push({
      key,
      label: date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
      total: 0,
      resolved: 0,
    });
  }

  return months;
}

const getAnalyticsOverview = async (req, res) => {
  try {
    const [complaints, departments, citizens, officers] = await Promise.all([
      Complaint.find().populate('department', 'name').sort({ createdAt: -1 }),
      Department.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'citizen', isActive: true }),
      User.countDocuments({ role: 'officer', isActive: true }),
    ]);

    const summary = {
      totalComplaints: complaints.length,
      resolvedComplaints: complaints.filter((complaint) => complaint.status === 'Resolved').length,
      pendingComplaints: complaints.filter((complaint) => complaint.status === 'Pending').length,
      inProgressComplaints: complaints.filter((complaint) => complaint.status === 'In Progress').length,
      rejectedComplaints: complaints.filter((complaint) => complaint.status === 'Rejected').length,
      totalDepartments: departments,
      totalCitizens: citizens,
      totalOfficers: officers,
    };
    summary.resolutionRate = summary.totalComplaints
      ? Math.round((summary.resolvedComplaints / summary.totalComplaints) * 100)
      : 0;

    const departmentMap = new Map();
    complaints.forEach((complaint) => {
      const departmentId = String(complaint.department?._id || complaint.department || 'unassigned');
      const departmentName = complaint.department?.name || 'Unassigned';
      const currentStats =
        departmentMap.get(departmentId) ||
        {
          departmentId,
          name: departmentName,
          total: 0,
          resolved: 0,
          pending: 0,
          inProgress: 0,
          rejected: 0,
          resolutionRate: 0,
        };

      currentStats.total += 1;

      if (complaint.status === 'Resolved') currentStats.resolved += 1;
      if (complaint.status === 'Pending') currentStats.pending += 1;
      if (complaint.status === 'In Progress') currentStats.inProgress += 1;
      if (complaint.status === 'Rejected') currentStats.rejected += 1;

      departmentMap.set(departmentId, currentStats);
    });

    const departmentBreakdown = [...departmentMap.values()]
      .map((item) => ({
        ...item,
        resolutionRate: item.total ? Math.round((item.resolved / item.total) * 100) : 0,
      }))
      .sort((left, right) => right.total - left.total);

    const monthlyTrend = buildRecentMonths(6);
    const trendMap = new Map(monthlyTrend.map((item) => [item.key, item]));

    complaints.forEach((complaint) => {
      const createdAt = new Date(complaint.createdAt);
      const key = `${createdAt.getFullYear()}-${String(createdAt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = trendMap.get(key);
      if (!bucket) return;

      bucket.total += 1;
      if (complaint.status === 'Resolved') {
        bucket.resolved += 1;
      }
    });

    res.json({
      summary,
      departmentBreakdown,
      monthlyTrend,
      statusBreakdown: [
        { status: 'Pending', count: summary.pendingComplaints },
        { status: 'In Progress', count: summary.inProgressComplaints },
        { status: 'Resolved', count: summary.resolvedComplaints },
        { status: 'Rejected', count: summary.rejectedComplaints },
      ],
    });
  } catch (err) {
    handleControllerError(res, err, 'Unable to load analytics right now. Please try again.');
  }
};

module.exports = { getAnalyticsOverview };
