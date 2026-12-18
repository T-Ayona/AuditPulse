-- ============================================================
-- Engineering Audit & CAPA Management System - Seed Data
-- Run AFTER schema.sql
-- All passwords = "Password123" (bcrypt hash, 12 rounds)
-- ============================================================

-- ============================================================
-- DEPARTMENTS (no manager FK yet)
-- ============================================================
INSERT INTO departments (id, name, description) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Safety & Compliance', 'Handles all safety inspections and regulatory compliance audits'),
  ('11111111-1111-1111-1111-111111111102', 'Quality Assurance', 'Manages product quality, ISO audits, and process improvement'),
  ('11111111-1111-1111-1111-111111111103', 'Production & Manufacturing', 'Oversees manufacturing processes and equipment inspections')
ON CONFLICT DO NOTHING;

-- ============================================================
-- USERS (password = "Password123")
-- bcrypt hash for "Password123" with 12 rounds
-- ============================================================
INSERT INTO users (id, name, email, password_hash, role, department_id, is_active, force_password_change) VALUES
  (
    'aa000000-0000-0000-0000-000000000001',
    'System Admin',
    'admin@company.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6kPJTSMm2i',
    'admin',
    NULL,
    TRUE,
    FALSE
  ),
  (
    'aa000000-0000-0000-0000-000000000002',
    'Sarah Chen',
    'sarah@company.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6kPJTSMm2i',
    'auditor',
    '11111111-1111-1111-1111-111111111101',
    TRUE,
    FALSE
  ),
  (
    'aa000000-0000-0000-0000-000000000003',
    'James Malik',
    'james@company.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6kPJTSMm2i',
    'auditor',
    '11111111-1111-1111-1111-111111111102',
    TRUE,
    FALSE
  ),
  (
    'aa000000-0000-0000-0000-000000000004',
    'Dr. Patricia Osei',
    'patricia@company.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6kPJTSMm2i',
    'manager',
    '11111111-1111-1111-1111-111111111101',
    TRUE,
    FALSE
  ),
  (
    'aa000000-0000-0000-0000-000000000005',
    'Raj Verma',
    'raj@company.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6kPJTSMm2i',
    'manager',
    '11111111-1111-1111-1111-111111111102',
    TRUE,
    FALSE
  ),
  (
    'aa000000-0000-0000-0000-000000000006',
    'Tom Bradley',
    'tom@company.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6kPJTSMm2i',
    'employee',
    '11111111-1111-1111-1111-111111111101',
    TRUE,
    FALSE
  ),
  (
    'aa000000-0000-0000-0000-000000000007',
    'Aisha Nkosi',
    'aisha@company.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6kPJTSMm2i',
    'employee',
    '11111111-1111-1111-1111-111111111101',
    TRUE,
    FALSE
  ),
  (
    'aa000000-0000-0000-0000-000000000008',
    'Luca Romano',
    'luca@company.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6kPJTSMm2i',
    'employee',
    '11111111-1111-1111-1111-111111111102',
    TRUE,
    FALSE
  ),
  (
    'aa000000-0000-0000-0000-000000000009',
    'Emily Zhang',
    'emily@company.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6kPJTSMm2i',
    'employee',
    '11111111-1111-1111-1111-111111111102',
    TRUE,
    FALSE
  )
ON CONFLICT DO NOTHING;

-- Update department managers
UPDATE departments SET manager_id = 'aa000000-0000-0000-0000-000000000004' WHERE id = '11111111-1111-1111-1111-111111111101';
UPDATE departments SET manager_id = 'aa000000-0000-0000-0000-000000000005' WHERE id = '11111111-1111-1111-1111-111111111102';

-- ============================================================
-- AUDIT TEMPLATES
-- ============================================================
INSERT INTO audit_templates (id, name, audit_type, checklist_items, created_by, is_active) VALUES
  (
    'bb000000-0000-0000-0000-000000000001',
    'Safety Inspection Checklist',
    'Safety',
    '[
      {"id": 1, "section": "Fire Safety", "question": "Fire extinguishers serviced within 12 months?", "expected_answer": "Yes", "is_required": true},
      {"id": 2, "section": "Fire Safety", "question": "Emergency exits clearly marked and unobstructed?", "expected_answer": "Yes", "is_required": true},
      {"id": 3, "section": "Fire Safety", "question": "Fire drill conducted in last 6 months?", "expected_answer": "Yes", "is_required": true},
      {"id": 4, "section": "PPE", "question": "All workers wearing required PPE?", "expected_answer": "Yes", "is_required": true},
      {"id": 5, "section": "PPE", "question": "PPE storage area clean and organized?", "expected_answer": "Yes", "is_required": false},
      {"id": 6, "section": "Hazard Management", "question": "Chemical storage areas properly labeled?", "expected_answer": "Yes", "is_required": true},
      {"id": 7, "section": "Hazard Management", "question": "SDS sheets accessible for all chemicals?", "expected_answer": "Yes", "is_required": true},
      {"id": 8, "section": "Equipment", "question": "Machine guarding in place and functional?", "expected_answer": "Yes", "is_required": true},
      {"id": 9, "section": "Equipment", "question": "Equipment maintenance logs up to date?", "expected_answer": "Yes", "is_required": false},
      {"id": 10, "section": "Training", "question": "Safety training records current for all employees?", "expected_answer": "Yes", "is_required": true}
    ]',
    'aa000000-0000-0000-0000-000000000001',
    TRUE
  ),
  (
    'bb000000-0000-0000-0000-000000000002',
    'ISO 9001 Internal Audit Checklist',
    'ISO',
    '[
      {"id": 1, "section": "Document Control", "question": "All documents have version numbers and approval signatures?", "expected_answer": "Yes", "is_required": true},
      {"id": 2, "section": "Document Control", "question": "Obsolete documents removed from circulation?", "expected_answer": "Yes", "is_required": true},
      {"id": 3, "section": "Process Control", "question": "Process parameters monitored and recorded?", "expected_answer": "Yes", "is_required": true},
      {"id": 4, "section": "Process Control", "question": "Non-conforming products identified and segregated?", "expected_answer": "Yes", "is_required": true},
      {"id": 5, "section": "Customer Focus", "question": "Customer complaints logged and tracked?", "expected_answer": "Yes", "is_required": true},
      {"id": 6, "section": "Continuous Improvement", "question": "CAPA process followed for all non-conformances?", "expected_answer": "Yes", "is_required": true},
      {"id": 7, "section": "Internal Audits", "question": "Internal audit schedule maintained?", "expected_answer": "Yes", "is_required": false},
      {"id": 8, "section": "Management Review", "question": "Management review meetings held quarterly?", "expected_answer": "Yes", "is_required": false}
    ]',
    'aa000000-0000-0000-0000-000000000001',
    TRUE
  )
ON CONFLICT DO NOTHING;

-- ============================================================
-- AUDITS
-- ============================================================
INSERT INTO audits (id, title, department_id, template_id, auditor_id, audit_date, status, notes) VALUES
  (
    'cc000000-0000-0000-0000-000000000001',
    'Q3 2024 Safety Inspection',
    '11111111-1111-1111-1111-111111111101',
    'bb000000-0000-0000-0000-000000000001',
    'aa000000-0000-0000-0000-000000000002',
    '2024-09-10',
    'completed',
    'Annual Q3 safety inspection covering all areas of the Safety & Compliance department.'
  ),
  (
    'cc000000-0000-0000-0000-000000000002',
    'ISO 9001 Internal Audit — Q3',
    '11111111-1111-1111-1111-111111111102',
    'bb000000-0000-0000-0000-000000000002',
    'aa000000-0000-0000-0000-000000000003',
    '2024-09-12',
    'in_progress',
    'Quarterly internal ISO 9001 audit for Quality Assurance department.'
  ),
  (
    'cc000000-0000-0000-0000-000000000003',
    'Monthly Fire Safety Check — September 2024',
    '11111111-1111-1111-1111-111111111101',
    'bb000000-0000-0000-0000-000000000001',
    'aa000000-0000-0000-0000-000000000002',
    '2024-09-15',
    'completed',
    'Monthly fire safety walkthrough inspection.'
  )
ON CONFLICT DO NOTHING;

-- ============================================================
-- FINDINGS
-- ============================================================
INSERT INTO findings (id, audit_id, title, description, severity, source, status, is_recurring, confirmed_by, confirmed_at) VALUES
  (
    'dd000000-0000-0000-0000-000000000001',
    'cc000000-0000-0000-0000-000000000001',
    'Fire Extinguisher Records Missing',
    'Three fire extinguishers in Building A (stations 4, 7, and 9) do not have current inspection tags. The last recorded inspection dates are over 14 months ago, exceeding the mandatory 12-month service interval.',
    'critical',
    'manual',
    'capa_created',
    FALSE,
    'aa000000-0000-0000-0000-000000000002',
    NOW() - INTERVAL '5 days'
  ),
  (
    'dd000000-0000-0000-0000-000000000002',
    'cc000000-0000-0000-0000-000000000001',
    'PPE Storage Non-Compliance',
    'Personal Protective Equipment storage area in the main workshop does not meet regulatory standards. Hard hats and safety vests are stored directly on the floor rather than on designated racks. Several items show signs of damage and have not been removed from service.',
    'major',
    'manual',
    'capa_created',
    FALSE,
    'aa000000-0000-0000-0000-000000000002',
    NOW() - INTERVAL '5 days'
  ),
  (
    'dd000000-0000-0000-0000-000000000003',
    'cc000000-0000-0000-0000-000000000001',
    'Safety Training Records Incomplete',
    'Review of safety training records revealed that 4 out of 12 employees in the department do not have up-to-date safety training certifications. Training records for hazardous materials handling are missing for 2 employees.',
    'major',
    'ai_suggested',
    'open',
    FALSE,
    NULL,
    NULL
  ),
  (
    'dd000000-0000-0000-0000-000000000004',
    'cc000000-0000-0000-0000-000000000002',
    'Machine Inspection Log Gaps',
    'Equipment maintenance logs for CNC machines M-201, M-204, and M-207 show a 3-week gap in inspection records. This non-conformance with ISO 9001 Clause 7.1.3 could indicate undocumented maintenance or missed inspections.',
    'major',
    'ai_suggested',
    'capa_created',
    TRUE,
    'aa000000-0000-0000-0000-000000000003',
    NOW() - INTERVAL '3 days'
  ),
  (
    'dd000000-0000-0000-0000-000000000005',
    'cc000000-0000-0000-0000-000000000002',
    'Non-Conforming Product Not Segregated',
    'Batch QA-2024-089 has been flagged as non-conforming but has not been physically segregated from conforming inventory. This creates risk of non-conforming products entering the supply chain.',
    'critical',
    'ai_suggested',
    'open',
    FALSE,
    NULL,
    NULL
  ),
  (
    'dd000000-0000-0000-0000-000000000006',
    'cc000000-0000-0000-0000-000000000003',
    'Emergency Exit Blocked in Building B',
    'The secondary emergency exit in Building B is partially blocked by stored equipment pallets. This is a critical safety violation that must be remediated immediately.',
    'critical',
    'manual',
    'capa_created',
    FALSE,
    'aa000000-0000-0000-0000-000000000002',
    NOW() - INTERVAL '2 days'
  )
ON CONFLICT DO NOTHING;

-- ============================================================
-- CAPAs
-- ============================================================
INSERT INTO capas (id, finding_id, title, description, required_action, severity, status, created_by, assigned_to, due_date, is_overdue) VALUES
  (
    'ee000000-0000-0000-0000-000000000001',
    'dd000000-0000-0000-0000-000000000001',
    'Fire Extinguisher Records Missing — Corrective Action',
    'Three fire extinguishers in Building A are missing current inspection tags.',
    'Schedule immediate inspection and servicing of all three fire extinguishers (stations 4, 7, and 9) in Building A. Update inspection tags and log all services in the maintenance system.',
    'critical',
    'open',
    'aa000000-0000-0000-0000-000000000004',
    'aa000000-0000-0000-0000-000000000006',
    CURRENT_DATE + 7,
    FALSE
  ),
  (
    'ee000000-0000-0000-0000-000000000002',
    'dd000000-0000-0000-0000-000000000004',
    'Machine Inspection Log Gaps — Corrective Action',
    'Equipment maintenance logs for CNC machines show a 3-week gap, violating ISO 9001 Clause 7.1.3.',
    'Review and reconstruct maintenance records for CNC machines M-201, M-204, and M-207. Implement a daily log-signing procedure.',
    'major',
    'open',
    'aa000000-0000-0000-0000-000000000005',
    'aa000000-0000-0000-0000-000000000008',
    CURRENT_DATE - 2,
    TRUE
  ),
  (
    'ee000000-0000-0000-0000-000000000003',
    'dd000000-0000-0000-0000-000000000002',
    'PPE Storage Non-Compliance — Corrective Action',
    'PPE storage area does not meet regulatory standards. Items stored on floor, several damaged items not removed from service.',
    'Install proper PPE storage racks. Remove all damaged PPE from service. Create an inventory of all PPE items with condition ratings.',
    'major',
    'pending_review',
    'aa000000-0000-0000-0000-000000000004',
    'aa000000-0000-0000-0000-000000000007',
    CURRENT_DATE + 14,
    FALSE
  )
ON CONFLICT DO NOTHING;

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
INSERT INTO notifications (user_id, type, title, message, is_read, related_id, related_type) VALUES
  (
    'aa000000-0000-0000-0000-000000000006',
    'capa_assigned',
    'New CAPA Assigned to You',
    'You have been assigned a critical corrective action: "Fire Extinguisher Records Missing". Due in 7 days. Please log in to view details.',
    FALSE,
    'ee000000-0000-0000-0000-000000000001',
    'capa'
  ),
  (
    'aa000000-0000-0000-0000-000000000008',
    'capa_assigned',
    'New CAPA Assigned to You',
    'You have been assigned a corrective action: "Machine Inspection Log Gaps". This CAPA is now overdue. Please take immediate action.',
    FALSE,
    'ee000000-0000-0000-0000-000000000002',
    'capa'
  ),
  (
    'aa000000-0000-0000-0000-000000000004',
    'evidence_submitted',
    'Evidence Submitted for Review',
    'Aisha Nkosi has submitted evidence for CAPA: "PPE Storage Non-Compliance". Please review and approve or reject.',
    FALSE,
    'ee000000-0000-0000-0000-000000000003',
    'capa'
  ),
  (
    'aa000000-0000-0000-0000-000000000007',
    'capa_assigned',
    'New CAPA Assigned to You',
    'You have been assigned a corrective action: "PPE Storage Non-Compliance". Due in 14 days.',
    TRUE,
    'ee000000-0000-0000-0000-000000000003',
    'capa'
  )
ON CONFLICT DO NOTHING;

-- ============================================================
-- CHECKLIST RESPONSES
-- ============================================================
INSERT INTO audit_checklist_responses (audit_id, checklist_item_id, response, comment) VALUES
  ('cc000000-0000-0000-0000-000000000001', 1, 'no', 'Stations 4, 7, 9 missing inspection tags'),
  ('cc000000-0000-0000-0000-000000000001', 2, 'yes', NULL),
  ('cc000000-0000-0000-0000-000000000001', 3, 'yes', 'Last drill: August 2024'),
  ('cc000000-0000-0000-0000-000000000001', 4, 'partial', '2 workers observed without hard hats'),
  ('cc000000-0000-0000-0000-000000000001', 5, 'no', 'PPE stored on floor, racks needed'),
  ('cc000000-0000-0000-0000-000000000001', 6, 'yes', NULL),
  ('cc000000-0000-0000-0000-000000000001', 7, 'yes', NULL),
  ('cc000000-0000-0000-0000-000000000001', 8, 'yes', NULL),
  ('cc000000-0000-0000-0000-000000000001', 9, 'no', 'Logs missing for 3-week period'),
  ('cc000000-0000-0000-0000-000000000001', 10, 'no', '4 employees missing certifications')
ON CONFLICT DO NOTHING;

SELECT 'Seed data loaded successfully!' AS status;
