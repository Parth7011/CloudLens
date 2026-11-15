export async function getProviders(req, res) {
  res.json({
    providers: [
      {
        id: 'prov_aws_01',
        name: 'Amazon Web Services',
        code: 'aws',
        status: 'connected',
        accountId: '1234-5678-9012',
        roleArn: 'arn:aws:iam::123456789012:role/CloudLensFinOpsAuditRole',
        lastSyncAt: '2026-11-15T12:00:00Z',
        syncStatus: 'idle'
      }
    ]
  });
}

export async function syncAws(req, res) {
  res.status(202).json({
    message: 'AWS sync job enqueued',
    jobId: `sync_${Date.now()}`,
    status: 'pending',
    provider: 'aws'
  });
}
