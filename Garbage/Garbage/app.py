from flask import Flask, render_template, request, jsonify, redirect, url_for, flash, send_file
import json
from datetime import datetime, timedelta
import io

app = Flask(__name__)
app.secret_key = 'nts-nihon-global'

reports_data = [
    {
        'id': 'ENV-2024-001',
        'title': 'Q1 Waste Reduction Analysis',
        'submission_date': 'Jan 15, 2024',
        'category': 'Waste Management',
        'status': 'approved',
        'description': 'Comprehensive analysis of waste reduction strategies implemented in Q1 2024.'
    },
    {
        'id': 'ENV-2024-002',
        'title': 'Energy Efficiency Report',
        'submission_date': 'Jan 28, 2024',
        'category': 'Energy Usage',
        'status': 'pending',
        'description': 'Assessment of energy consumption patterns and efficiency improvements.'
    },
    {
        'id': 'ENV-2024-003',
        'title': 'Water Usage Optimization Plan',
        'submission_date': 'Feb 5, 2024',
        'category': 'Water Conservation',
        'status': 'in-progress',
        'description': 'Strategic plan for optimizing water usage across all facilities.'
    },
    {
        'id': 'ENV-2024-004',
        'title': 'Carbon Footprint Assessment',
        'submission_date': 'Feb 10, 2024',
        'category': 'Energy Usage',
        'status': 'approved',
        'description': 'Detailed assessment of carbon emissions and reduction strategies.'
    },
    {
        'id': 'ENV-2024-005',
        'title': 'Sustainable Waste Management Strategy',
        'submission_date': 'Feb 12, 2024',
        'category': 'Waste Management',
        'status': 'in-progress',
        'description': 'Long-term strategy for implementing sustainable waste management practices.'
    },
    {
        'id': 'ENV-2024-006',
        'title': 'Renewable Energy Implementation Plan',
        'submission_date': 'Mar 1, 2024',
        'category': 'Energy Usage',
        'status': 'approved',
        'description': 'Comprehensive plan for implementing renewable energy solutions.'
    },
    {
        'id': 'ENV-2024-007',
        'title': 'Green Building Standards Review',
        'submission_date': 'Mar 5, 2024',
        'category': 'Carbon Footprint',
        'status': 'pending',
        'description': 'Review of current building standards and recommendations for green improvements.'
    },
    {
        'id': 'ENV-2024-008',
        'title': 'Environmental Impact Assessment',
        'submission_date': 'Mar 10, 2024',
        'category': 'Waste Management',
        'status': 'in-progress',
        'description': 'Assessment of environmental impact of current operations and mitigation strategies.'
    }
]

@app.route('/')
def home():
    return render_template('reports.html', reports=reports_data)

@app.route('/report-submitted')
def report_submitted():
    report_data = {
        'id': 'ENV-2024-001',
        'time': '14:30 GMT',
        'date': 'January 23, 2024',
        'category': 'Marine Debris',
        'location': 'Port of Singapore',
        'type': 'Plastic Waste',
        'quantity': 'Approximately 50kg',
        'status': 'Submitted for Review'
    }
    return render_template('report_submitted.html', report=report_data)

@app.route('/new-report', methods=['GET', 'POST'])
def new_report():
    if request.method == 'POST':
        try:
            data = request.get_json()
            if not data:
                return jsonify({'success': False, 'error': 'No data received'}), 400
            
            new_report = {
                'id': f'ENV-2024-{len(reports_data) + 1:03d}',
                'title': data.get('title', ''),
                'submission_date': datetime.now().strftime('%b %d, %Y'),
                'category': data.get('category', ''),
                'status': 'pending',
                'description': data.get('description', '')
            }
            reports_data.append(new_report)
            print(f"New report created: {new_report['id']}")
            return jsonify({'success': True, 'report': new_report})
        except Exception as e:
            print(f"Error creating report: {e}")
            return jsonify({'success': False, 'error': str(e)}), 500
    else:
        flash('New Report form will be opened', 'info')
        return redirect(url_for('home'))

@app.route('/search')
def search_reports():
    query = request.args.get('q', '')
    status_filter = request.args.get('status', '')
    date_filter = request.args.get('date', '')
    
    print(f"Search request - Query: '{query}', Status: '{status_filter}', Date: '{date_filter}'")
    
    filtered_reports = reports_data.copy()
    
    if query:
        filtered_reports = [r for r in filtered_reports if query.lower() in r['title'].lower() or query.lower() in r['id'].lower()]
        print(f"After query filter: {len(filtered_reports)} reports")
    
    if status_filter and status_filter != 'all':
        filtered_reports = [r for r in filtered_reports if r['status'] == status_filter]
        print(f"After status filter: {len(filtered_reports)} reports")
    
    if date_filter and date_filter != 'all':
        filtered_reports = filter_by_date_range(filtered_reports, date_filter)
        print(f"After date filter: {len(filtered_reports)} reports")
    
    print(f"Final result: {len(filtered_reports)} reports")
    return jsonify(filtered_reports)

def filter_by_date_range(reports, date_range):
    today = datetime.now()
    
    if date_range == 'today':
        today_str = today.strftime('%b %d, %Y')
        return [r for r in reports if r['submission_date'] == today_str]
    elif date_range == 'week':
        week_ago = today - timedelta(days=7)
        return [r for r in reports if is_date_in_range(r['submission_date'], week_ago, today)]
    elif date_range == 'month':
        month_ago = today - timedelta(days=30)
        return [r for r in reports if is_date_in_range(r['submission_date'], month_ago, today)]
    elif date_range == 'year':
        year_ago = today - timedelta(days=365)
        return [r for r in reports if is_date_in_range(r['submission_date'], year_ago, today)]
    
    return reports

def is_date_in_range(date_str, start_date, end_date):
    try:
        report_date = datetime.strptime(date_str, '%b %d, %Y')
        return start_date <= report_date <= end_date
    except ValueError as e:
        print(f"Error parsing date '{date_str}': {e}")
        return False


@app.route('/report/<report_id>')
def view_report(report_id):
    print(f"View request for report: {report_id}")
    report = next((r for r in reports_data if r['id'] == report_id), None)
    if report:
        print(f"Found report: {report['title']}")
        return jsonify(report)
    print(f"Report {report_id} not found")
    return jsonify({'error': 'Report not found'}), 404

@app.route('/report/<report_id>/edit')
def edit_report(report_id):
    print(f"Edit request for report: {report_id}")
    report = next((r for r in reports_data if r['id'] == report_id), None)
    if report:
        print(f"Editing report: {report['title']}")
        flash(f'Edit report {report_id} - {report["title"]}', 'info')
    else:
        print(f"Report {report_id} not found for edit")
        flash(f'Report {report_id} not found', 'error')
    return redirect(url_for('home'))

@app.route('/edit-report', methods=['POST'])
def edit_report_post():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'success': False, 'error': 'No data received'}), 400
        
        report_id = data.get('id')
        if not report_id:
            return jsonify({'success': False, 'error': 'No report ID provided'}), 400
        
        report_index = next((i for i, r in enumerate(reports_data) if r['id'] == report_id), None)
        if report_index is None:
            return jsonify({'success': False, 'error': 'Report not found'}), 404
        
        reports_data[report_index].update({
            'title': data.get('title', ''),
            'category': data.get('category', ''),
            'status': data.get('status', 'pending'),
            'description': data.get('description', '')
        })
        
        print(f"Report {report_id} updated successfully")
        return jsonify({'success': True, 'report': reports_data[report_index]})
        
    except Exception as e:
        print(f"Error updating report: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/report/<report_id>/delete')
def delete_report(report_id):
    print(f"Delete request for report: {report_id}")
    global reports_data
    report = next((r for r in reports_data if r['id'] == report_id), None)
    if report:
        print(f"Deleting report: {report['title']}")
        reports_data = [r for r in reports_data if r['id'] != report_id]
        flash(f'Report {report_id} deleted successfully', 'success')
    else:
        print(f"Report {report_id} not found for delete")
        flash(f'Report {report_id} not found', 'error')
    return redirect(url_for('home'))

@app.route('/report/<report_id>/download')
def download_report(report_id):
    print(f"Download request for report: {report_id}")
    report = next((r for r in reports_data if r['id'] == report_id), None)
    
    if not report:
        print(f"Report {report_id} not found")
        flash('Report not found', 'error')
        return redirect(url_for('home'))
    
    try:
        content = f"""Environmental Initiative Report
        
Report ID: {report['id']}
Title: {report['title']}
Submission Date: {report['submission_date']}
Category: {report['category']}
Status: {report['status']}

Report Content:
This is a sample report content for {report['title']}.
The report contains detailed analysis and recommendations for environmental initiatives.

Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
        """
        
        file_obj = io.BytesIO(content.encode('utf-8'))
        file_obj.seek(0)
        
        filename = f"{report['id']}_{report['title'].replace(' ', '_')}.txt"
        print(f"Downloading file: {filename}")
        
        return send_file(
            file_obj,
            as_attachment=True,
            download_name=filename,
            mimetype='text/plain'
        )
    except Exception as e:
        print(f"Error creating download for report {report_id}: {e}")
        flash('Error creating download', 'error')
        return redirect(url_for('home'))

@app.route('/api/stats')
def get_stats():
    total = len(reports_data)
    approved = len([r for r in reports_data if r['status'] == 'approved'])
    pending = len([r for r in reports_data if r['status'] == 'pending'])
    in_progress = len([r for r in reports_data if r['status'] == 'in-progress'])
    
    return jsonify({
        'total': total,
        'approved': approved,
        'pending': pending,
        'in_progress': in_progress
    })

if __name__ == '__main__':
    app.run(debug=True) 