let MOCK_SETTINGS = {
  currency: 'USD',
  dateFormat: 'YYYY-MM-DD',
  notificationEmail: 'alex.rivera@cloudlens.dev',
  anomalyAlertThreshold: 20,
  dailyDigestEnabled: true
};

export async function getSettings(req, res) {
  res.json({ data: MOCK_SETTINGS });
}

export async function updateSettings(req, res) {
  MOCK_SETTINGS = { ...MOCK_SETTINGS, ...req.body };
  res.json({ message: 'Settings updated successfully', data: MOCK_SETTINGS });
}
