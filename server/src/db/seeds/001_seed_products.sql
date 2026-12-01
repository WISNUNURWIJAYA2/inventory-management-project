-- Seed 001: Initial Products
INSERT INTO products (sku, name, description, category, price, stock, low_stock_threshold, unit, is_active)
VALUES
  ('BRG-608-RS', 'Precision Ball Bearing 608RS', 'ABEC-7 deep groove steel shield', 'Mechanical', 15.00, 4, 25, 'pcs', TRUE),
  ('MTR-NEM-1748', 'Stepper Motor NEMA 17 48mm', '1.8 deg, 2A bipolar 4-wire', 'Electronics', 85.00, 82, 15, 'pcs', TRUE),
  ('FLD-HYD-4620', 'Hydraulic Fluid ISO VG 46 (20L)', 'Anti-wear zinc formulation', 'Fluids', 120.00, 0, 8, 'cans', TRUE),
  ('BLT-HEX-0825', 'Hex Flange Bolt M8x25 Zinc', 'Grade 8.8 DIN 6921', 'Fasteners', 12.50, 18, 50, 'boxes', TRUE),
  ('TLS-CAL-150S', 'Digital Caliper 150mm Stainless', 'Resolution 0.01mm LCD screen', 'Tools', 45.00, 35, 5, 'units', TRUE),
  ('ELC-THM-MX4', 'Thermal Paste Arctic MX-4 4g', 'Carbon-based thermal compound', 'Electronics', 9.50, 0, 20, 'tubes', TRUE),
  ('BEL-GT2-0605', 'Timing Belt GT2 6mm Rubber (5m)', 'Fiberglass reinforced pitch 2mm', 'Mechanical', 18.00, 14, 10, 'rolls', TRUE),
  ('ORG-SL-KIT', 'Silicone O-Ring Seal Kit 419pcs', 'NBR industrial oil resistant metric', 'Mechanical', 32.00, 2, 12, 'kits', TRUE)
ON CONFLICT (sku) DO NOTHING;
