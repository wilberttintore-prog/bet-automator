#!/usr/bin/env python3
"""
Export Markov configuration from Excel to CSV files for Next.js integration
"""
import openpyxl
import csv
import sys
from pathlib import Path

def export_vista_sheet(wb, sheet_name, output_file):
    """Export VISTA M2 or M3 sheet to CSV"""
    print(f"Exporting {sheet_name}...")

    ws = wb[sheet_name]

    # Get configuration cells
    config = {
        'total_sequences': ws['C1'].value,
        'filtered_count': ws['C2'].value,
        'another_count': ws['C3'].value,
        'freq_threshold': ws['C5'].value,
        'n_seq_threshold': ws['D5'].value,
        'p_cond_threshold': ws['E5'].value,
        'range1_min': ws['E1'].value,
        'range1_max': ws['F1'].value,
        'range2_min': ws['E2'].value,
        'range2_max': ws['F2'].value,
        'use_mod_filter': ws['D3'].value,
    }

    # Save configuration
    config_file = output_file.replace('.csv', '_config.json')
    import json
    with open(config_file, 'w') as f:
        json.dump(config, f, indent=2)
    print(f"  ✅ Saved config to {config_file}")

    # Export data rows (starting from row 7)
    with open(output_file, 'w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)

        # Write header from row 6
        header_row = []
        for col in range(1, 15):  # Columns A-N
            cell_value = ws.cell(6, col).value
            if cell_value:
                header_row.append(str(cell_value))
        writer.writerow(header_row)

        # Write data rows
        row_count = 0
        for row_idx in range(7, ws.max_row + 1):
            # Check if first cell is empty (end of data)
            first_cell = ws.cell(row_idx, 1).value
            if first_cell is None:
                break

            row_data = []
            for col in range(1, 15):  # Columns A-N
                cell_value = ws.cell(row_idx, col).value
                row_data.append(str(cell_value) if cell_value is not None else '')
            writer.writerow(row_data)
            row_count += 1

        print(f"  ✅ Exported {row_count} rows to {output_file}")

def export_markov_order_sheet(wb, sheet_name, output_file):
    """Export MARKOV ORDEN 2 or 3 sheet to CSV"""
    print(f"Exporting {sheet_name}...")

    ws = wb[sheet_name]

    with open(output_file, 'w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)

        # Write header from row 6
        header_row = []
        for col in range(1, 5):  # Columns A-D
            cell_value = ws.cell(6, col).value
            if cell_value:
                header_row.append(str(cell_value))
        writer.writerow(header_row)

        # Write data rows
        row_count = 0
        for row_idx in range(7, ws.max_row + 1):
            # Check if first cell is empty (end of data)
            first_cell = ws.cell(row_idx, 1).value
            if first_cell is None:
                break

            row_data = []
            for col in range(1, 5):  # Columns A-D
                cell_value = ws.cell(row_idx, col).value
                row_data.append(str(cell_value) if cell_value is not None else '')
            writer.writerow(row_data)
            row_count += 1

        print(f"  ✅ Exported {row_count} rows to {output_file}")

def main():
    # Path to Excel file
    excel_file = Path(__file__).parent.parent / 'legacy-code' / 'ANDAR Vida 108 Final CAPTURA .xlsm'

    if not excel_file.exists():
        print(f"❌ Excel file not found: {excel_file}")
        sys.exit(1)

    print(f"📖 Loading Excel file: {excel_file}")
    wb = openpyxl.load_workbook(excel_file, data_only=True)

    # Create output directory
    output_dir = Path(__file__).parent.parent / 'data' / 'markov-config'
    output_dir.mkdir(parents=True, exist_ok=True)

    # Export sheets
    export_vista_sheet(wb, 'VISTA M2', str(output_dir / 'vista_m2.csv'))
    export_vista_sheet(wb, 'VISTA M3', str(output_dir / 'vista_m3.csv'))
    export_markov_order_sheet(wb, 'MARKOV ORDEN 2', str(output_dir / 'markov_order_2.csv'))
    export_markov_order_sheet(wb, 'MARKOV ORDEN 3', str(output_dir / 'markov_order_3.csv'))

    print("\n✅ All Markov configuration exported successfully!")
    print(f"📁 Output directory: {output_dir}")

if __name__ == '__main__':
    main()
