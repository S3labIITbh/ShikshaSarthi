// Older counselling records may lack a schoolId. Only look them up by a
// student ID already verified against the current school's student roster.
function counsellingRecordScope(schoolId) {
  return {
    $or: [{ schoolId }, { schoolId: null }],
  };
}

module.exports = { counsellingRecordScope };
