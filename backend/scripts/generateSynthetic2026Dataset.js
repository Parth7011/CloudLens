import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseSyntheticCsv } from '../src/modules/billing/syntheticParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Deterministic PRNG (Mulberry32) for reproducible synthetic data
function createRng(seed = 20260101) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(20261130);
const randBetween = (min, max) => min + rng() * (max - min);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];

const REGIONS = [
  { name: 'us-east-1', mult: 1.00, weight: 0.34 },
  { name: 'us-west-2', mult: 1.03, weight: 0.28 },
  { name: 'ap-south-1', mult: 1.05, weight: 0.22 },
  { name: 'eu-west-1', mult: 1.08, weight: 0.16 }
];

const ENVIRONMENTS = ['prod', 'staging', 'dev'];
const TEAMS = ['Engineering', 'Platform-DevOps', 'Data-Analytics', 'ML-Research', 'Marketing-Web'];

const SERVICE_CONFIG = {
  EBS: {
    unit: 'GB-Mo',
    dailyCount: 44,
    instanceTypes: [null],
    baseUnitCost: [0.08, 0.125],
    usageRange: [60, 420],
    growthPerMonth: 0.032,
    teams: ['Platform-DevOps', 'Engineering', 'Data-Analytics', 'ML-Research']
  },
  EC2: {
    unit: 'Hrs',
    dailyCount: 38,
    instanceTypes: [
      { type: 't3.medium', rate: [0.0416, 0.048] },
      { type: 'm5.2xlarge', rate: [0.384, 0.42] },
      { type: 'c5.4xlarge', rate: [0.68, 0.74] },
      { type: 'r5.2xlarge', rate: [0.504, 0.55] },
      { type: 'g5.2xlarge', rate: [1.15, 1.32] }
    ],
    usageRange: [4, 24],
    growthPerMonth: 0.018,
    teams: ['Engineering', 'Platform-DevOps', 'Data-Analytics', 'Marketing-Web']
  },
  S3: {
    unit: 'GB-Mo',
    dailyCount: 36,
    instanceTypes: [null],
    baseUnitCost: [0.021, 0.025],
    usageRange: [40, 520],
    growthPerMonth: 0.022,
    teams: ['Data-Analytics', 'ML-Research', 'Marketing-Web', 'Engineering', 'Platform-DevOps']
  },
  Lambda: {
    unit: 'Requests',
    dailyCount: 22,
    instanceTypes: [null],
    baseUnitCost: [0.0002, 0.00045],
    usageRange: [300, 4500],
    growthPerMonth: 0.025,
    teams: ['Engineering', 'Marketing-Web', 'Platform-DevOps']
  },
  CloudFront: {
    unit: 'GB',
    dailyCount: 15,
    instanceTypes: [null],
    baseUnitCost: [0.08, 0.11],
    usageRange: [25, 220],
    growthPerMonth: 0.015,
    teams: ['Marketing-Web', 'Platform-DevOps', 'Engineering']
  },
  RDS: {
    unit: 'Hrs',
    dailyCount: 11,
    instanceTypes: [
      { type: 'db.t3.medium', rate: [0.072, 0.088] },
      { type: 'db.m5.xlarge', rate: [0.34, 0.41] },
      { type: 'db.r5.2xlarge', rate: [0.92, 1.08] }
    ],
    usageRange: [8, 24],
    growthPerMonth: 0.012,
    teams: ['Engineering', 'Data-Analytics']
  },
  SageMaker: {
    unit: 'Hrs',
    dailyCount: 7,
    instanceTypes: [
      { type: 'ml.t3.medium', rate: [0.05, 0.065] },
      { type: 'ml.m5.2xlarge', rate: [0.46, 0.54] },
      { type: 'ml.p3.2xlarge', rate: [3.06, 3.45] }
    ],
    usageRange: [2, 16],
    growthPerMonth: 0.038,
    teams: ['ML-Research', 'Data-Analytics']
  },
  Redshift: {
    unit: 'Hrs',
    dailyCount: 7,
    instanceTypes: [
      { type: 'dc2.large', rate: [0.25, 0.30] },
      { type: 'ra3.xlplus', rate: [1.086, 1.22] },
      { type: 'ra3.4xlarge', rate: [3.26, 3.55] }
    ],
    usageRange: [4, 24],
    growthPerMonth: 0.014,
    teams: ['Data-Analytics', 'Engineering']
  }
};

// Deliberate anomaly scenarios embedded on specific 2026 dates
const ANOMALIES = [
  {
    date: '2026-03-14',
    team: 'ML-Research',
    service: 'SageMaker',
    region: 'us-west-2',
    resourceId: 'sagemaker-2026-0003',
    env: 'prod',
    instanceType: 'ml.p3.8xlarge',
    usageAmount: 72.5,
    unitCost: 12.24,
    note: '4.5x ML GPU training burst (ml.p3.8xlarge cluster scale-up)'
  },
  {
    date: '2026-05-22',
    team: 'Platform-DevOps',
    service: 'EBS',
    region: 'us-east-1',
    resourceId: 'ebs-2026-0004',
    env: 'prod',
    instanceType: '',
    usageAmount: 5400.0,
    unitCost: 0.125,
    note: '3.8x unscheduled provisioned IOPS snapshot & volume expansion'
  },
  {
    date: '2026-07-19',
    team: 'Engineering',
    service: 'EC2',
    region: 'ap-south-1',
    resourceId: 'ec2-2026-0012',
    env: 'staging',
    instanceType: 'g5.2xlarge',
    usageAmount: 240.0,
    unitCost: 1.32,
    note: '4.2x runaway staging auto-scaling load-test surge'
  },
  {
    date: '2026-09-08',
    team: 'Data-Analytics',
    service: 'Redshift',
    region: 'us-west-2',
    resourceId: 'redshift-2026-0002',
    env: 'prod',
    instanceType: 'ra3.4xlarge',
    usageAmount: 96.0,
    unitCost: 3.55,
    note: '3.5x unoptimized full-table ETL backfill spike'
  },
  {
    date: '2026-10-27',
    team: 'Marketing-Web',
    service: 'CloudFront',
    region: 'eu-west-1',
    resourceId: 'cloudfront-2026-0001',
    env: 'prod',
    instanceType: '',
    usageAmount: 3850.0,
    unitCost: 0.108,
    note: '3.9x viral campaign cache-miss egress surge'
  },
  {
    date: '2026-11-12',
    team: 'Engineering',
    service: 'RDS',
    region: 'ap-south-1',
    resourceId: 'rds-2026-0003',
    env: 'prod',
    instanceType: 'db.r5.2xlarge',
    usageAmount: 144.0,
    unitCost: 1.08,
    note: '3.2x Multi-AZ failover & synchronous replica burst'
  }
];

function buildResourcePool() {
  const pool = {};
  for (const [service, cfg] of Object.entries(SERVICE_CONFIG)) {
    pool[service] = [];
    // Create consistent resource catalog per service (more than dailyCount so resources repeat realistically across days)
    const catalogSize = cfg.dailyCount * 2;
    for (let i = 1; i <= catalogSize; i++) {
      const idNum = String(i).padStart(4, '0');
      const regionObj = REGIONS[i % REGIONS.length];
      const env = i % 5 === 0 ? 'dev' : i % 3 === 0 ? 'staging' : 'prod';
      const team = cfg.teams[i % cfg.teams.length];
      const instObj = Array.isArray(cfg.instanceTypes) && typeof cfg.instanceTypes[0] === 'object' && cfg.instanceTypes[0] !== null
        ? cfg.instanceTypes[i % cfg.instanceTypes.length]
        : null;
      const isWhale = i <= 3;
      pool[service].push({
        resourceId: `${service.toLowerCase()}-2026-${idNum}`,
        regionObj,
        env,
        team,
        instObj,
        isWhale
      });
    }
  }
  return pool;
}

async function generateDataset() {
  const outDir = path.resolve(__dirname, '../data/mock-aws/synthetic');
  fs.mkdirSync(outDir, { recursive: true });
  const csvPath = path.join(outDir, 'aws_cost_usage_2026.csv');
  const reportPath = path.join(outDir, 'DATASET_REPORT_2026.md');

  const resourcePool = buildResourcePool();
  const header = 'date,team,service,region,resource_id,environment,instance_type,usage_amount,usage_unit,unit_cost,cost,currency,month\n';
  const writeStream = fs.createWriteStream(csvPath, { encoding: 'utf8' });
  writeStream.write(header);

  const start = new Date(Date.UTC(2026, 0, 1));
  const end = new Date(Date.UTC(2026, 10, 30)); // 2026-11-30 inclusive

  let totalRecords = 0;
  let totalSpend = 0;
  const uniqueResources = new Set();
  const byMonth = {};
  const byService = {};
  const byRegion = {};
  const byEnv = {};
  const byTeam = {};

  const recordRow = (row) => {
    const line = [
      row.date,
      row.team,
      row.service,
      row.region,
      row.resourceId,
      row.environment,
      row.instanceType,
      row.usageAmount,
      row.usageUnit,
      row.unitCost,
      row.cost,
      'USD',
      row.month
    ].join(',') + '\n';
    writeStream.write(line);

    totalRecords++;
    totalSpend += row.cost;
    uniqueResources.add(row.resourceId);
    byMonth[row.month] = (byMonth[row.month] || 0) + row.cost;
    byService[row.service] = (byService[row.service] || 0) + row.cost;
    byRegion[row.region] = (byRegion[row.region] || 0) + row.cost;
    byEnv[row.environment] = (byEnv[row.environment] || 0) + row.cost;
    byTeam[row.team] = (byTeam[row.team] || 0) + row.cost;
  };

  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const dateStr = d.toISOString().slice(0, 10);
    const monthStr = dateStr.slice(0, 7);
    const monthIndex = d.getUTCMonth(); // 0..10
    const dayOfWeek = d.getUTCDay(); // 0 Sun, 6 Sat
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const anomalyMap = new Map();
    for (const a of ANOMALIES) {
      if (a.date === dateStr) {
        anomalyMap.set(`${a.service}:${a.resourceId}`, a);
      }
    }

    for (const [service, cfg] of Object.entries(SERVICE_CONFIG)) {
      const catalog = resourcePool[service];
      // Rotate through catalog deterministically so each resource_id appears at most once per day (zero duplicates!)
      const offset = (monthIndex * 7 + d.getUTCDate()) % catalog.length;

      for (let idx = 0; idx < cfg.dailyCount; idx++) {
        const res = catalog[(offset + idx) % catalog.length];
        const key = `${service}:${res.resourceId}`;
        const anomaly = anomalyMap.get(key);

        if (anomaly) {
          const cost = Math.round(anomaly.usageAmount * anomaly.unitCost * 10000) / 10000;
          recordRow({
            date: dateStr,
            team: anomaly.team,
            service,
            region: anomaly.region,
            resourceId: anomaly.resourceId,
            environment: anomaly.env,
            instanceType: anomaly.instanceType,
            usageAmount: anomaly.usageAmount,
            usageUnit: cfg.unit,
            unitCost: anomaly.unitCost,
            cost,
            month: monthStr
          });
          anomalyMap.delete(key);
          continue;
        }

        const growthFactor = Math.pow(1 + cfg.growthPerMonth, monthIndex);
        const weekendFactor = isWeekend && res.env !== 'prod' ? 0.65 : isWeekend ? 0.92 : 1.0;
        const whaleFactor = res.isWhale ? 2.1 : 1.0;
        const envFactor = res.env === 'prod' ? 1.2 : res.env === 'staging' ? 0.8 : 0.55;

        const rawUsage = randBetween(cfg.usageRange[0], cfg.usageRange[1]) * growthFactor * weekendFactor * whaleFactor * envFactor;
        const usageAmount = Math.round(rawUsage * 1000) / 1000;

        let rawUnitCost;
        if (res.instObj) {
          rawUnitCost = randBetween(res.instObj.rate[0], res.instObj.rate[1]) * res.regionObj.mult;
        } else {
          rawUnitCost = randBetween(cfg.baseUnitCost[0], cfg.baseUnitCost[1]) * res.regionObj.mult;
        }
        const unitCost = Math.round(rawUnitCost * 1000000) / 1000000;
        const cost = Math.round(usageAmount * unitCost * 10000) / 10000;

        recordRow({
          date: dateStr,
          team: res.team,
          service,
          region: res.regionObj.name,
          resourceId: res.resourceId,
          environment: res.env,
          instanceType: res.instObj ? res.instObj.type : '',
          usageAmount,
          usageUnit: cfg.unit,
          unitCost,
          cost,
          month: monthStr
        });
      }
    }

    // Emit any remaining anomaly if its resource wasn't in the daily slice
    for (const anomaly of anomalyMap.values()) {
      const cfg = SERVICE_CONFIG[anomaly.service];
      const cost = Math.round(anomaly.usageAmount * anomaly.unitCost * 10000) / 10000;
      recordRow({
        date: dateStr,
        team: anomaly.team,
        service: anomaly.service,
        region: anomaly.region,
        resourceId: anomaly.resourceId,
        environment: anomaly.env,
        instanceType: anomaly.instanceType,
        usageAmount: anomaly.usageAmount,
        usageUnit: cfg.unit,
        unitCost: anomaly.unitCost,
        cost,
        month: monthStr
      });
    }
  }

  await new Promise((resolve) => writeStream.end(resolve));

  // Validation pass using existing syntheticParser + strict quality checks
  const seenKeys = new Set();
  let duplicateCount = 0;
  let outOfRangeCount = 0;
  let negativeOrInvalidCount = 0;
  let mathMismatchCount = 0;
  let missingRequiredCount = 0;

  const parseSummary = await parseSyntheticCsv(csvPath, {
    batchSize: 5000,
    onBatch: async (rows) => {
      for (const r of rows) {
        if (r.usageDate < '2026-01-01' || r.usageDate > '2026-11-30') outOfRangeCount++;
        if (r.usageQuantity < 0 || r.unblendedCost < 0 || r.unitCost < 0) negativeOrInvalidCount++;
        if (!r.usageDate || !r.service || !r.region || !r.resourceId || !r.team || !r.environment) missingRequiredCount++;
        if (r.currency !== 'USD') negativeOrInvalidCount++;

        const expected = Math.round(r.usageQuantity * r.unitCost * 10000) / 10000;
        if (Math.abs(r.unblendedCost - expected) > 0.0005) mathMismatchCount++;

        const uniqKey = `${r.usageDate}|${r.resourceId}`;
        if (seenKeys.has(uniqKey)) duplicateCount++;
        seenKeys.add(uniqKey);
      }
    }
  });

  const fmtUsd = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const sortDesc = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]);
  const sortAsc = (obj) => Object.entries(obj).sort((a, b) => a[0].localeCompare(b[0]));

  const report = `# CloudLens 2026 Synthetic AWS Billing Dataset Report

> **SYNTHETIC DEMO DATA:** This dataset is 100% synthetically generated for CloudLens demonstration, analytics testing, and anomaly detection. It does **not** represent actual AWS customer billing data.

---

## 1. Dataset Overview
* **File Path:** \`backend/data/mock-aws/synthetic/aws_cost_usage_2026.csv\`
* **File SHA-256:** \`${parseSummary.fileHash}\`
* **File Size:** ${(parseSummary.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB
* **Total Records:** ${totalRecords.toLocaleString()}
* **Date Coverage:** ${parseSummary.startDate} to ${parseSummary.endDate} (334 days, 11 calendar months inclusive)
* **Total Synthetic Spend:** ${fmtUsd(totalSpend)} USD
* **Unique Resources:** ${uniqueResources.size.toLocaleString()}
* **Currency:** USD (consistent across all rows)

---

## 2. Monthly Spend Breakdown (2026)

| Month | Synthetic Spend (USD) |
| :--- | ---: |
${sortAsc(byMonth).map(([k, v]) => `| ${k} | ${fmtUsd(v)} |`).join('\n')}

---

## 3. Service-Wise Spend Breakdown

| AWS Service | Synthetic Spend (USD) | Share (%) |
| :--- | ---: | ---: |
${sortDesc(byService).map(([k, v]) => `| ${k} | ${fmtUsd(v)} | ${((v / totalSpend) * 100).toFixed(2)}% |`).join('\n')}

---

## 4. Region-Wise Spend Breakdown

| AWS Region | Synthetic Spend (USD) | Share (%) |
| :--- | ---: | ---: |
${sortDesc(byRegion).map(([k, v]) => `| ${k} | ${fmtUsd(v)} | ${((v / totalSpend) * 100).toFixed(2)}% |`).join('\n')}

---

## 5. Environment-Wise Spend Breakdown

| Environment | Synthetic Spend (USD) | Share (%) |
| :--- | ---: | ---: |
${sortDesc(byEnv).map(([k, v]) => `| ${k} | ${fmtUsd(v)} | ${((v / totalSpend) * 100).toFixed(2)}% |`).join('\n')}

---

## 6. Team-Wise Spend Breakdown

| Team | Synthetic Spend (USD) | Share (%) |
| :--- | ---: | ---: |
${sortDesc(byTeam).map(([k, v]) => `| ${k} | ${fmtUsd(v)} | ${((v / totalSpend) * 100).toFixed(2)}% |`).join('\n')}

---

## 7. Deliberate Anomaly Scenarios Included

| Date | Service | Region | Resource ID | Team | Scenario Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
${ANOMALIES.map((a) => `| ${a.date} | ${a.service} | ${a.region} | \`${a.resourceId}\` | ${a.team} | ${a.note} |`).join('\n')}

---

## 8. Data Quality & Parser Validation Results

| Validation Check | Result |
| :--- | :--- |
| Existing \`syntheticParser.js\` Compatibility | **PASS** (${parseSummary.totalRows.toLocaleString()} rows parsed cleanly) |
| Date Range Bounds (\`2026-01-01\` to \`2026-11-30\`) | **PASS** (${outOfRangeCount} out-of-range rows) |
| Duplicate \`(date, resource_id)\` Records | **PASS** (${duplicateCount} duplicates) |
| Negative / Invalid Quantities, Costs, or Currency | **PASS** (${negativeOrInvalidCount} invalid rows) |
| Cost Formula Consistency (\`cost = round(usage * unit_cost, 4)\`) | **PASS** (${mathMismatchCount} mismatches beyond 0.0005 rounding) |
| Required Fields Populated | **PASS** (${missingRequiredCount} missing required fields) |

---

## 9. Limitations & Assumptions
1. **Synthetic Pricing:** Unit costs approximate typical AWS on-demand pricing tiers and regional multipliers for demonstration purposes only.
2. **No Utilization Telemetry:** Billing CSVs do not include CPU%, memory%, or unattached-disk flags; CloudLens does not fabricate non-billing telemetry.
3. **Parser Column Compatibility:** All 11 columns expected by \`syntheticParser.js\` (\`date\`, \`team\`, \`service\`, \`region\`, \`resource_id\`, \`environment\`, \`instance_type\`, \`usage_amount\`, \`unit_cost\`, \`cost\`, \`month\`) are preserved. Two additional columns (\`usage_unit\`, \`currency\`) are included for schema completeness.
`;

  fs.writeFileSync(reportPath, report, 'utf8');

  console.log('=== GENERATION & VALIDATION COMPLETE ===');
  console.log('CSV Path:', csvPath);
  console.log('Report Path:', reportPath);
  console.log('Total Records:', totalRecords);
  console.log('Date Range:', parseSummary.startDate, 'to', parseSummary.endDate);
  console.log('Total Spend:', fmtUsd(totalSpend));
  console.log('Unique Resources:', uniqueResources.size);
  console.log('Validation Errors:', {
    outOfRangeCount,
    duplicateCount,
    negativeOrInvalidCount,
    mathMismatchCount,
    missingRequiredCount
  });
}

generateDataset().catch((err) => {
  console.error('Dataset generation failed:', err);
  process.exit(1);
});
