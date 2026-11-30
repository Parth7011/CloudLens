import fs from 'fs';
import readline from 'readline';
import crypto from 'crypto';

/**
 * Validates expected header columns for synthetic AWS billing CSV files.
 */
const EXPECTED_HEADERS = [
  'date', 'team', 'service', 'region', 'resource_id',
  'environment', 'instance_type', 'usage_amount', 'unit_cost', 'cost', 'month'
];

const DEFAULT_USAGE_UNITS = {
  EC2: 'Hrs',
  RDS: 'Hrs',
  Redshift: 'Hrs',
  SageMaker: 'Hrs',
  S3: 'GB-Mo',
  EBS: 'GB-Mo',
  CloudFront: 'GB',
  Lambda: 'Requests'
};

function resolveUsageUnit(service, csvUsageUnit) {
  if (csvUsageUnit && csvUsageUnit.trim()) {
    return csvUsageUnit.trim();
  }
  return DEFAULT_USAGE_UNITS[service] || 'Units';
}

/**
 * Calculates SHA-256 hash of a file efficiently using a stream.
 */
export async function calculateFileHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', chunk => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', err => reject(err));
  });
}

/**
 * Fast streaming parser for the synthetic AWS billing CSV.
 * Reads line by line without holding the full file in memory.
 *
 * @param {string} filePath - Absolute or relative path to CSV file
 * @param {Object} options - Options including onBatch callback and batchSize
 * @returns {Promise<Object>} Import summary stats
 */
export async function parseSyntheticCsv(filePath, options = {}) {
  const {
    batchSize = 1000,
    maxRows = null, // Optional limit for dry-run testing
    onBatch = null   // Async callback: async (rows, batchIndex) => void
  } = options;

  if (!fs.existsSync(filePath)) {
    throw new Error(`Billing CSV file not found: ${filePath}`);
  }

  const fileStats = fs.statSync(filePath);
  const fileHash = await calculateFileHash(filePath);

  const fileStream = fs.createReadStream(filePath, { encoding: 'utf8' });
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineNumber = 0;
  let headerMap = null;
  let currentBatch = [];
  let batchIndex = 0;
  let totalRows = 0;
  let totalCost = 0;
  let minDate = null;
  let maxDate = null;

  for await (const rawLine of rl) {
    const line = rawLine.trim();
    if (!line) continue;

    lineNumber++;

    // Process header
    if (lineNumber === 1) {
      const headers = line.split(',').map(h => h.trim());
      const missingHeaders = EXPECTED_HEADERS.filter(h => !headers.includes(h));
      if (missingHeaders.length > 0) {
        throw new Error(`CSV is missing required synthetic billing headers: ${missingHeaders.join(', ')}`);
      }
      headerMap = new Map();
      headers.forEach((h, idx) => headerMap.set(h, idx));
      continue;
    }

    if (maxRows && totalRows >= maxRows) {
      break;
    }

    // Split CSV columns (note: synthetic dataset columns do not contain commas or escaped quotes)
    const cols = line.split(',');

    const dateVal = cols[headerMap.get('date')]?.trim();
    const teamVal = cols[headerMap.get('team')]?.trim();
    const serviceVal = cols[headerMap.get('service')]?.trim();
    const regionVal = cols[headerMap.get('region')]?.trim();
    const resourceIdVal = cols[headerMap.get('resource_id')]?.trim();
    const envVal = cols[headerMap.get('environment')]?.trim();
    const instanceTypeVal = cols[headerMap.get('instance_type')]?.trim() || null;
    const usageAmount = parseFloat(cols[headerMap.get('usage_amount')] || '0');
    const unitCost = parseFloat(cols[headerMap.get('unit_cost')] || '0');
    const costVal = parseFloat(cols[headerMap.get('cost')] || '0');
    const usageUnitVal = headerMap.has('usage_unit') ? cols[headerMap.get('usage_unit')]?.trim() : null;
    const currencyVal = headerMap.has('currency') ? cols[headerMap.get('currency')]?.trim() : null;

    if (!dateVal || !serviceVal || isNaN(costVal)) {
      continue; // Skip invalid row
    }

    // Track dates & cost
    if (!minDate || dateVal < minDate) minDate = dateVal;
    if (!maxDate || dateVal > maxDate) maxDate = dateVal;
    totalCost += costVal;
    totalRows++;

    const record = {
      usageDate: dateVal,
      team: teamVal || 'General',
      service: serviceVal,
      region: regionVal || 'global',
      resourceId: resourceIdVal || null,
      environment: envVal || 'production',
      instanceType: instanceTypeVal,
      usageQuantity: isNaN(usageAmount) ? 0 : usageAmount,
      usageUnit: resolveUsageUnit(serviceVal, usageUnitVal),
      unitCost: isNaN(unitCost) ? 0 : unitCost,
      unblendedCost: costVal,
      currency: currencyVal || 'USD',
      rowIndex: totalRows
    };

    currentBatch.push(record);

    if (currentBatch.length >= batchSize) {
      if (onBatch) {
        await onBatch(currentBatch, batchIndex);
      }
      batchIndex++;
      currentBatch = [];
    }
  }

  // Flush remaining rows
  if (currentBatch.length > 0 && onBatch) {
    await onBatch(currentBatch, batchIndex);
    batchIndex++;
  }

  return {
    fileHash,
    fileSizeBytes: fileStats.size,
    totalRows,
    totalCost: Math.round(totalCost * 10000) / 10000,
    startDate: minDate,
    endDate: maxDate,
    batchCount: batchIndex
  };
}
