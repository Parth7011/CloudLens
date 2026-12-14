import { resolveUserId } from '../models/userModel.js';
import {
  SUPPORTED_ANOMALY_SERVICES,
  ANOMALY_DETECTION_CONFIG,
  detectAndPersistAnomalies,
  findAnomaliesByUserId,
  updateAnomalyStatusById
} from '../models/anomalyModel.js';
import { AppError } from '../utils/AppError.js';

export {
  SUPPORTED_ANOMALY_SERVICES,
  ANOMALY_DETECTION_CONFIG,
  detectAndPersistAnomalies
};

function mapStatusToFrontend(dbStatus) {
  if (dbStatus === 'new') return 'uninvestigated';
  if (dbStatus === 'investigating') return 'acknowledged';
  if (dbStatus === 'resolved' || dbStatus === 'ignored') return 'resolved';
  return dbStatus || 'uninvestigated';
}

function mapStatusToDb(status) {
  if (status === 'uninvestigated') return 'new';
  if (status === 'acknowledged') return 'investigating';
  return status;
}

/**
 * Returns detected cost anomalies formatted cleanly for AnomaliesPage.
 * Anomaly scanning runs ONLY when explicitly requested via ?refresh=true (or POST /api/v1/anomalies/scan).
 */
export async function getAnomalies(req, res, next) {
  try {
    const userId = await resolveUserId(req);

    if (req.query.refresh === 'true') {
      await detectAndPersistAnomalies(userId);
    }

    const rows = await findAnomaliesByUserId(userId);

    const { status, service, severity } = req.query;
    let items = rows.map((r) => {
      const expectedCost = parseFloat(r.expectedCost);
      const actualCost = parseFloat(r.actualCost);
      const impactAmount = parseFloat(r.impactAmount);
      const pct = parseFloat(r.percentageIncrease);
      const computedSeverity = pct >= 500 || impactAmount >= 500 ? 'critical' : pct >= 145 ? 'high' : 'medium';

      const resourceMatch = r.rootCause?.match(/\[resource:([^\]]+)\]/);
      const resourceId = resourceMatch ? resourceMatch[1] : `${r.service.toLowerCase()}/${r.region || 'global'}/prod-workload`;

      return {
        id: r.id,
        ruleId: (r.detectionRule || 'RESOURCE_30D_ROLLING_BASELINE').toUpperCase(),
        title: `${r.service} Spend Surge in ${r.region || 'us-east-1'}`,
        service: r.service,
        resourceId,
        region: r.region || 'global',
        environment: 'production',
        detectedAt: r.detectedAt ? new Date(r.detectedAt).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : '',
        usageDate: r.usageDate,
        severity: computedSeverity,
        status: mapStatusToFrontend(r.status),
        baselineCost: expectedCost,
        observedCost: actualCost,
        surgeAmount: impactAmount,
        expectedCost,
        actualCost,
        impactAmount,
        percentageIncrease: pct,
        detectionRule: r.detectionRule,
        rootCause: r.rootCause,
        recommendation: `Review ${r.service} scaling policies and provisioned capacity for ${resourceId} in ${r.region || 'this region'}.`
      };
    });

    if (severity && severity !== 'all') {
      items = items.filter((a) => a.severity === severity);
    }
    if (status && status !== 'all') {
      items = items.filter((a) => a.status === status || mapStatusToDb(status) === a.status);
    }
    if (service && service !== 'all') {
      items = items.filter((a) => a.service.toLowerCase().includes(service.toLowerCase()));
    }

    res.json({
      data: items,
      summary: {
        totalAnomalies: items.length,
        totalImpact: Math.round(items.reduce((sum, a) => sum + a.impactAmount, 0) * 100) / 100
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Triggers an on-demand resource-level anomaly scan across all 8 services.
 */
export async function scanAnomalies(req, res, next) {
  try {
    const userId = await resolveUserId(req);
    const result = await detectAndPersistAnomalies(userId);
    res.json({
      status: 'completed',
      scannedAt: new Date().toISOString(),
      ...result
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAnomalyStatus(req, res, next) {
  try {
    const userId = await resolveUserId(req);
    const { id } = req.params;
    const { status } = req.body || {};
    const dbStatus = mapStatusToDb(status);

    if (!['new', 'investigating', 'resolved', 'ignored'].includes(dbStatus)) {
      throw new AppError('Invalid status value', 400, 'VALIDATION_ERROR');
    }

    const updated = await updateAnomalyStatusById(id, userId, dbStatus);

    if (!updated) {
      throw new AppError(`Anomaly with id ${id} not found`, 404, 'NOT_FOUND');
    }

    res.json({
      message: 'Anomaly status updated successfully',
      data: {
        ...updated,
        status: mapStatusToFrontend(updated.status)
      }
    });
  } catch (err) {
    next(err);
  }
}
