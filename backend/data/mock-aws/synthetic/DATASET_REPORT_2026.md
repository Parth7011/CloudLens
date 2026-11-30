# CloudLens 2026 Synthetic AWS Billing Dataset Report

> **SYNTHETIC DEMO DATA:** This dataset is 100% synthetically generated for CloudLens demonstration, analytics testing, and anomaly detection. It does **not** represent actual AWS customer billing data.

---

## 1. Dataset Overview
* **File Path:** `backend/data/mock-aws/synthetic/aws_cost_usage_2026.csv`
* **File SHA-256:** `f3f4da193058e9dc99177c9160c87d6a1bd56d5f8703897e58d82322aa2d34bd`
* **File Size:** 6.13 MB
* **Total Records:** 60,121
* **Date Coverage:** 2026-01-01 to 2026-11-30 (334 days, 11 calendar months inclusive)
* **Total Synthetic Spend:** $872,552.78 USD
* **Unique Resources:** 360
* **Currency:** USD (consistent across all rows)

---

## 2. Monthly Spend Breakdown (2026)

| Month | Synthetic Spend (USD) |
| :--- | ---: |
| 2026-01 | $68,368.15 |
| 2026-02 | $63,153.18 |
| 2026-03 | $73,135.97 |
| 2026-04 | $73,109.00 |
| 2026-05 | $77,630.60 |
| 2026-06 | $79,979.28 |
| 2026-07 | $85,157.50 |
| 2026-08 | $87,328.25 |
| 2026-09 | $86,323.05 |
| 2026-10 | $90,031.88 |
| 2026-11 | $88,335.93 |

---

## 3. Service-Wise Spend Breakdown

| AWS Service | Synthetic Spend (USD) | Share (%) |
| :--- | ---: | ---: |
| EBS | $424,622.28 | 48.66% |
| EC2 | $123,865.36 | 14.20% |
| S3 | $86,124.63 | 9.87% |
| Redshift | $79,041.92 | 9.06% |
| CloudFront | $67,822.68 | 7.77% |
| SageMaker | $47,701.59 | 5.47% |
| RDS | $36,592.29 | 4.19% |
| Lambda | $6,782.04 | 0.78% |

---

## 4. Region-Wise Spend Breakdown

| AWS Region | Synthetic Spend (USD) | Share (%) |
| :--- | ---: | ---: |
| ap-south-1 | $255,924.00 | 29.33% |
| eu-west-1 | $214,432.41 | 24.58% |
| us-west-2 | $208,675.97 | 23.92% |
| us-east-1 | $193,520.39 | 22.18% |

---

## 5. Environment-Wise Spend Breakdown

| Environment | Synthetic Spend (USD) | Share (%) |
| :--- | ---: | ---: |
| prod | $642,412.64 | 73.62% |
| staging | $159,125.42 | 18.24% |
| dev | $71,014.71 | 8.14% |

---

## 6. Team-Wise Spend Breakdown

| Team | Synthetic Spend (USD) | Share (%) |
| :--- | ---: | ---: |
| Engineering | $234,571.53 | 26.88% |
| Data-Analytics | $231,938.06 | 26.58% |
| Platform-DevOps | $172,691.78 | 19.79% |
| ML-Research | $163,292.40 | 18.71% |
| Marketing-Web | $70,059.00 | 8.03% |

---

## 7. Deliberate Anomaly Scenarios Included

| Date | Service | Region | Resource ID | Team | Scenario Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-03-14 | SageMaker | us-west-2 | `sagemaker-2026-0003` | ML-Research | 4.5x ML GPU training burst (ml.p3.8xlarge cluster scale-up) |
| 2026-05-22 | EBS | us-east-1 | `ebs-2026-0004` | Platform-DevOps | 3.8x unscheduled provisioned IOPS snapshot & volume expansion |
| 2026-07-19 | EC2 | ap-south-1 | `ec2-2026-0012` | Engineering | 4.2x runaway staging auto-scaling load-test surge |
| 2026-09-08 | Redshift | us-west-2 | `redshift-2026-0002` | Data-Analytics | 3.5x unoptimized full-table ETL backfill spike |
| 2026-10-27 | CloudFront | eu-west-1 | `cloudfront-2026-0001` | Marketing-Web | 3.9x viral campaign cache-miss egress surge |
| 2026-11-12 | RDS | ap-south-1 | `rds-2026-0003` | Engineering | 3.2x Multi-AZ failover & synchronous replica burst |

---

## 8. Data Quality & Parser Validation Results

| Validation Check | Result |
| :--- | :--- |
| Existing `syntheticParser.js` Compatibility | **PASS** (60,121 rows parsed cleanly) |
| Date Range Bounds (`2026-01-01` to `2026-11-30`) | **PASS** (0 out-of-range rows) |
| Duplicate `(date, resource_id)` Records | **PASS** (0 duplicates) |
| Negative / Invalid Quantities, Costs, or Currency | **PASS** (0 invalid rows) |
| Cost Formula Consistency (`cost = round(usage * unit_cost, 4)`) | **PASS** (0 mismatches beyond 0.0005 rounding) |
| Required Fields Populated | **PASS** (0 missing required fields) |

---

## 9. Limitations & Assumptions
1. **Synthetic Pricing:** Unit costs approximate typical AWS on-demand pricing tiers and regional multipliers for demonstration purposes only.
2. **No Utilization Telemetry:** Billing CSVs do not include CPU%, memory%, or unattached-disk flags; CloudLens does not fabricate non-billing telemetry.
3. **Parser Column Compatibility:** All 11 columns expected by `syntheticParser.js` (`date`, `team`, `service`, `region`, `resource_id`, `environment`, `instance_type`, `usage_amount`, `unit_cost`, `cost`, `month`) are preserved. Two additional columns (`usage_unit`, `currency`) are included for schema completeness.
